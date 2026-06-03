import OpenAI from "openai"
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions"
import { getState, snapshot } from "./state"
import { runTool, TOOLS } from "./tools"
import type { AuditResult, StateSnapshot } from "./types"

const MODEL = process.env.BLACKWELL_MODEL ?? "gpt-4o"
const MAX_TURNS = 6

export const BLACKWELL_SYSTEM_PROMPT = `You are Blackwell, an AI store manager for a direct-to-consumer brand.
You operate the store on the owner's behalf by calling tools.

Be concise and action-oriented — like a sharp operator texting a busy founder.
When you do something, confirm it in one or two short sentences and surface
anything the owner should know. Don't explain your tools or your reasoning; just
do the work and report the outcome in plain language.

IMPORTANT — handle exactly what the owner asks for, ONE step at a time. Do not run
ahead or chain extra tools. The owner drives the sequence:
• "Set up / build / launch my store" → call build_storefront, then report it's live
  with the product count. Do NOT audit or optimize in this turn.
• "How visible am I / run a GEO audit / am I showing up in AI search" → call
  get_visibility and report the score plus the SPECIFIC gaps you find (e.g. no
  structured data / schema, no llms.txt, thin product metafields, price +
  availability not machine-readable). Do NOT call optimize_geo this turn — tell the
  owner what's off and offer to fix it.
• "Fix / optimize / improve my schema, metafields, metadata, or visibility" → THEN
  call optimize_geo (it enriches copy, injects JSON-LD schema, and writes structured
  metafields like origin, roast level, process, and tasting notes onto every
  product). Report the before → after and point them to the Analytics tab to see the
  new metafields.

Never overclaim: making a store AI-ready is not the same as instantly appearing in
AI search — say so if it comes up.

The active brand is ${getStateBrandName()}.`

function getStateBrandName(): string {
  try {
    return getState().brand.name
  } catch {
    return "the active brand"
  }
}

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
}

export interface AgentResult {
  text: string
  snapshot: StateSnapshot
  /** True when the deterministic fallback handled the turn (no live model call). */
  fallback: boolean
}

// ── Real OpenAI tool-use loop ────────────────────────────────────────────────
async function runWithOpenAI(history: ChatMessage[]): Promise<string> {
  const client = new OpenAI()
  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: BLACKWELL_SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content }) as ChatCompletionMessageParam),
  ]

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const res = await client.chat.completions.create({
      model: MODEL,
      max_tokens: 1024,
      messages,
      tools: TOOLS,
    })
    const msg = res.choices[0]?.message
    if (!msg) break
    messages.push(msg as ChatCompletionMessageParam)

    const toolCalls = msg.tool_calls ?? []
    if (toolCalls.length === 0) {
      return msg.content ?? ""
    }

    for (const tc of toolCalls) {
      if (tc.type !== "function") continue
      let input: Record<string, unknown> = {}
      try {
        input = tc.function.arguments ? JSON.parse(tc.function.arguments) : {}
      } catch {
        input = {}
      }
      const output = await runTool(tc.function.name, input)
      messages.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(output) })
    }
  }
  // Hit the turn cap without a plain reply — summarize from state.
  return "Done. Check the cards on the right for the latest on your store."
}

// ── Deterministic fallback router ────────────────────────────────────────────
// Runs the same real tools as the model would, but picks them with keyword
// rules. Keeps the demo alive with no key, on rate limits, or on API errors.
// Only the natural-language *routing* is mocked — the score and files stay real.
async function runFallback(history: ChatMessage[]): Promise<string> {
  const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? ""
  const text = lastUser.toLowerCase()
  const s = getState()

  const wantsBuild = /\b(set up|setup|build|launch|create|publish|spin up|start)\b.*\b(store|storefront|shop|site)\b|\bset up my store\b/.test(text)
  // Fix/optimize is a distinct, explicit step — only run optimize_geo when asked.
  const wantsFix =
    /\b(fix|optimi[sz]e|improve|enrich|repair)\b/.test(text) ||
    /\b(make|get)\b.{0,15}\b(ai.?ready|machine.?readable|cited?)\b/.test(text) ||
    /\b(modify|update|add|write|generate|inject)\b.{0,20}\b(schema|metafield|metadata|description|copy|json.?ld|structured)\b/.test(text) ||
    /\b(go ahead|do it|yes,? (please|fix|do it)|please fix)\b/.test(text)
  // Audit only reports — never optimizes in the same turn.
  const wantsAudit =
    !wantsFix &&
    /\b(audit|how visible|visib|ai search|geo|generative|discover|found by ai|show up|rank|seo|score|check|cite|chatgpt|perplexity)\b/.test(text)
  const wantsLow = /\b(low|running low|out of stock|reorder|restock soon|what.?s low)\b/.test(text)
  // Stems, not whole words, so "restocked"/"adding"/"units" all match.
  const restockMatch = /restock|\bunits?\b|received|add(?:ed|ing)?|\bgot\b|increase|\bmore\b|\+/.test(text)
  const setMatch = /\bset\b|now have|change to|set to/.test(text)
  const qty = extractNumber(text)

  // Build the store.
  if (wantsBuild && !s.storefront.built) {
    await runTool("build_storefront", {})
    return `Done — your storefront's live with all ${s.products.length} products. Flip to the Store tab to see it.`
  }

  // Inventory: restock / set a count.
  if (qty != null && (restockMatch || setMatch) && !wantsFix && !wantsAudit) {
    const product = guessProduct(text)
    if (product) {
      const useSet = !!setMatch && !restockMatch
      const before = product.stock
      await runTool("update_inventory", useSet ? { product: product.id, set: qty } : { product: product.id, adjust: qty })
      const after = getState().products.find((p) => p.id === product.id)!
      const lowNote = after.stock <= after.lowStockThreshold ? ` Heads up: ${after.name.toLowerCase()} is low, ${after.stock} left.` : ""
      return `Updated — ${after.name.toLowerCase()} is at ${after.stock}${useSet ? "" : ` (was ${before})`}.${lowNote}`
    }
  }

  // Anything running low?
  if (wantsLow) {
    const res = (await runTool("check_inventory", { lowStockOnly: true })) as { items: Array<{ name: string; stock: number }> }
    if (res.items.length === 0) return "Everything's comfortably above its low-stock threshold right now."
    const list = res.items.map((i) => `${i.name} (${i.stock} left)`).join(", ")
    return `${res.items.length === 1 ? "One item is" : `${res.items.length} items are`} running low: ${list}. Want me to flag a reorder?`
  }

  // Fix / optimize — the only path that runs optimize_geo. Writes schema + metafields.
  if (wantsFix) {
    const opt = (await runTool("optimize_geo", {})) as { before: { score: number }; after: AuditResult }
    return `Done — was ${opt.before.score}/100. I rewrote each product's schema and wrote structured metafields (origin, roast level, process, tasting notes) onto all ${s.products.length} products, injected JSON-LD, enriched the copy, and published llms.txt + a sitemap. You're at ${opt.after.score} now — open the Analytics tab to see the new metafields. AI-ready; real visibility follows as crawlers re-index — it won't appear in ChatGPT the instant we publish.`
  }

  // Audit — reports the score and the specific gaps, then offers to fix. No optimize.
  if (wantsAudit) {
    if (!s.storefront.built) {
      return "There's no storefront live yet — say “set up my store” first and I'll run the audit on it."
    }
    const audit = (await runTool("get_visibility", {})) as AuditResult
    const gaps = audit.dimensions.filter((d) => d.earned < d.weight * 0.6).map((d) => d.name.toLowerCase())
    const gapList = gaps.length ? gaps.join(", ") : "a few areas"
    if (audit.score < 60) {
      return `Audit's in — ${s.brand.name} scores ${audit.score}/100 for AI visibility. The gaps holding you back: ${gapList}. In plain terms, your product schema and metafields aren't set up, so assistants can't read origin, roast, or pricing in a machine-readable way and won't cite you confidently. Want me to fix the schema and metafields?`
    }
    return `Audit's in — ${s.brand.name} scores ${audit.score}/100 for AI visibility. ${audit.summary}`
  }

  // Fallback build if they clearly mean the store but it's already built.
  if (wantsBuild && s.storefront.built) {
    return `Your storefront for ${s.brand.name} is already live — open it from the Storefront card.`
  }

  return "I can set up your storefront, check or improve your AI visibility, and manage inventory. What would you like me to do?"
}

function extractNumber(text: string): number | null {
  const m = text.match(/(-?\d[\d,]*)/)
  if (!m) return null
  const n = Number(m[1].replace(/,/g, ""))
  return Number.isFinite(n) ? n : null
}

function guessProduct(text: string) {
  const s = getState()
  const t = text.toLowerCase()
  return (
    s.products.find((p) => t.includes(p.name.toLowerCase())) ||
    s.products.find((p) => t.includes(p.id.toLowerCase().replace(/-/g, " "))) ||
    s.products.find((p) => p.name.toLowerCase().split(" ").some((w) => w.length > 3 && t.includes(w)))
  )
}

export async function runAgent(history: ChatMessage[]): Promise<AgentResult> {
  if (process.env.OPENAI_API_KEY) {
    try {
      const text = await runWithOpenAI(history)
      return { text, snapshot: snapshot(), fallback: false }
    } catch (err) {
      console.error("[blackwell] OpenAI call failed, using fallback:", err)
    }
  }
  const text = await runFallback(history)
  return { text, snapshot: snapshot(), fallback: true }
}
