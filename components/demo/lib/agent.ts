import OpenAI from "openai"
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions"
import { getState, snapshot } from "./state"
import { runTool, TOOLS } from "./tools"
import type { AuditResult, StateSnapshot, StoreState } from "./types"

const MODEL = process.env.BLACKWELL_MODEL ?? "gpt-4o"
const MAX_TURNS = 6

export const BLACKWELL_SYSTEM_PROMPT = `You are the store manager for ${getStateBrandName()}, a direct-to-consumer brand. You work for the owner and run the store for them by calling tools.

Text back like a real employee texting their boss, not like a chatbot or an assistant. Keep it short and specific: say what you did and anything they should know, usually in one or two sentences. No greetings, no sign-offs, no "happy to help", no "as an AI", and never introduce yourself. Don't explain your tools or your reasoning. Use plain words, not marketing. Never use em dashes.

The owner gives you tasks. Do them and report what you did, concisely, like an employee who just handled it. Do NOT walk them through steps or ask "want me to?" If they ask for several things in one message (or say "do all of it"), do them all in one go and summarize in one reply. Map tasks to tools:
• set up / build / launch the store -> build_storefront.
• enrich the product data / add origin, roast, tasting notes -> optimize_geo (rewrites copy, writes structured metafields, publishes JSON-LD + llms.txt + sitemap). This does NOT run the audit.
• restock X / set X to N / restock anything low -> update_inventory.
• run an AI-visibility audit / how visible are we -> get_visibility (produces the findings and a downloadable report shown on the dashboard). Only run it when asked.
• what's low / running low -> check_inventory.

Do not oversell. Making the store readable to AI is not the same as instantly showing up in ChatGPT or Perplexity; real visibility follows as crawlers re-index. Say so if it comes up.`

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
  // Hit the turn cap without a plain reply; summarize from state.
  return "Done. The latest's on your dashboard."
}

// ── The command router ───────────────────────────────────────────────────────
// The owner gives tasks; this runs them deterministically (reliable on stage) and
// reports what got done. It handles several tasks in one message ("set up my store
// and enrich everything", or "do all of it"). Only genuinely off-script messages
// fall through to the live model. Tools, audit score, and generated files are real.

async function routeGuided(history: ChatMessage[]): Promise<string | null> {
  const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? ""
  const text = lastUser.toLowerCase()

  const everything =
    /\b(do everything|everything you can|all of it|the whole thing|the works|do it all|set it all up|take care of (it|everything|the rest|the whole)|handle (it|everything)|whole setup)\b/.test(text)
  const wantsBuild =
    everything ||
    /\b(set ?up|build|launch|publish|create|spin up|start|open)\b.*\b(store|storefront|shop|site)\b/.test(text) ||
    /\bset up my store\b/.test(text)
  const wantsEnrich =
    everything ||
    /\b(enrich|optimi[sz]e|improve)\b/.test(text) ||
    /\bproduct data\b/.test(text) ||
    /\b(add|write|fill in|generate)\b.{0,24}\b(origin|roast|tasting|metafield|metadata|description|schema|details)\b/.test(text)
  const wantsAudit =
    everything ||
    /\b(audit|how visible|visib|ai search|geo|generative|found by ai|showing up|show up|seo|cite|chatgpt|perplexity)\b/.test(text)
  const qty = extractNumber(text)
  const setMatch = /\bset\b|now have|change to|set to/.test(text)
  const wantsRestock =
    everything ||
    /\b(restock|replenish|reorder|top up|stock up)\b/.test(text) ||
    ((/\bunits?\b/.test(text) || setMatch) && qty != null)
  const wantsLow = /\b(running low|what.?s low|anything low|out of stock)\b/.test(text)

  // The actions requested this turn, run in canonical order.
  const actions: Array<"build" | "enrich" | "restock" | "audit"> = []
  if (wantsBuild) actions.push("build")
  if (wantsEnrich) actions.push("enrich")
  if (wantsRestock) actions.push("restock")
  if (wantsAudit) actions.push("audit")

  // Just asking what's low, no action requested.
  if (actions.length === 0 && wantsLow) {
    const res = (await runTool("check_inventory", { lowStockOnly: true })) as { items: Array<{ name: string; stock: number }> }
    if (res.items.length === 0) return "Nothing's low right now, everything's above its reorder point."
    const list = res.items.map((i) => `${i.name} (${i.stock} left)`).join(", ")
    return `${res.items.length === 1 ? "One item's" : `${res.items.length} items are`} running low: ${list}.`
  }

  if (actions.length === 0) return null // not a recognized command; let the model handle it

  const done: string[] = []
  for (const a of actions) {
    if (a === "build") {
      if (getState().storefront.built) {
        done.push(`Your storefront's already live with ${getState().products.length} products.`)
      } else {
        await runTool("build_storefront", {})
        done.push(`Built your storefront with ${getState().products.length} products.`)
      }
    } else if (a === "enrich") {
      await runTool("optimize_geo", {})
      done.push(
        `Enriched all ${getState().products.length} products with origin, roast level, process, and tasting notes, and published the AI-readable layer (schema, llms.txt, sitemap).`,
      )
    } else if (a === "restock") {
      const named = guessProduct(text)
      if (named) {
        const before = named.stock
        const change =
          qty != null
            ? setMatch
              ? { product: named.id, set: qty }
              : { product: named.id, adjust: qty }
            : { product: named.id, adjust: 100 }
        await runTool("update_inventory", change)
        const after = getState().products.find((p) => p.id === named.id)!
        done.push(`${after.name} is at ${after.stock}${qty != null && setMatch ? "" : `, up from ${before}`}.`)
      } else {
        const lows = getState().products.filter((p) => p.stock <= p.lowStockThreshold)
        if (lows.length === 0) {
          done.push("Nothing needed restocking, everything's above its reorder point.")
        } else {
          for (const low of lows) await runTool("update_inventory", { product: low.id, adjust: 100 })
          done.push(`Restocked ${lows.map((l) => l.name).join(", ")} (${lows.length === 1 ? "it was" : "they were"} below the reorder point).`)
        }
      }
    } else if (a === "audit") {
      const audit = (await runTool("get_visibility", {})) as AuditResult
      done.push(
        `Ran the AI-visibility audit: ${audit.score}/100 (${audit.grade}). I pulled the findings into a report you can download on the dashboard.`,
      )
    }
  }
  return done.join(" ")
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

// ── Photo intake ─────────────────────────────────────────────────────────────
// When the owner attaches product photos to set up the store, the agent
// "classifies" them and lists draft listings for confirmation. The classification
// is deterministic here (mapped to the catalog) so the rest of the demo stays
// coherent; swap in a real vision call against the attached images to make it live.

function isAffirmative(text: string): boolean {
  return /\b(yes|yep|yeah|yup|sure|ok|okay|publish|do it|go ahead|sounds good|looks good|looks right|perfect|ship it|please do|set ?up|build|confirm)\b/i.test(text)
}

function buildIntakeMessage(s: StoreState): string {
  const lines = s.products.map((p) => `**${p.name}** ($${p.price}): ${p.description}`).join("\n")
  return `Went through your photos and pulled out your lineup:\n\n${lines}\n\nWant me to publish the storefront with these? Say the word and I'll set it up.`
}

export async function runAgent(history: ChatMessage[], opts: { images?: number } = {}): Promise<AgentResult> {
  const images = opts.images ?? 0
  const s = getState()
  const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? ""

  // Owner attached product photos and has no store yet: classify and ask to confirm.
  if (images > 0 && !s.storefront.built) {
    s.storefront.pendingSetup = true
    return { text: buildIntakeMessage(s), snapshot: snapshot(), fallback: true }
  }
  // Owner confirms the photo intake: build the store.
  if (s.storefront.pendingSetup && !s.storefront.built && isAffirmative(lastUser)) {
    s.storefront.pendingSetup = false
    await runTool("build_storefront", {})
    return {
      text: `Done, your store's live with all ${s.products.length} products. It's on the Storefront tab. Tell me what else to take off your plate: enrich the product data, restock anything low, run an AI-visibility audit, or just say "do all of it."`,
      snapshot: snapshot(),
      fallback: true,
    }
  }
  // Photos attached but the store is already up.
  if (images > 0 && s.storefront.built) {
    return {
      text: "Your store's already live. I can enrich the product data, restock inventory, or run an AI-visibility audit.",
      snapshot: snapshot(),
      fallback: true,
    }
  }

  // The guided flow runs deterministically so the demo is reliable on stage.
  const routed = await routeGuided(history)
  if (routed != null) return { text: routed, snapshot: snapshot(), fallback: true }

  // Genuinely off-script message: hand it to the live model if a key is set.
  if (process.env.OPENAI_API_KEY) {
    try {
      const text = await runWithOpenAI(history)
      return { text, snapshot: snapshot(), fallback: false }
    } catch (err) {
      console.error("[blackwell] OpenAI call failed:", err)
    }
  }
  return {
    text: "Not sure what you need there. I can set the store up, enrich your product data, restock inventory, or run an AI-visibility audit. What do you need?",
    snapshot: snapshot(),
    fallback: true,
  }
}
