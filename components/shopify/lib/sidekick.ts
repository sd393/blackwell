// Sidekick — Shopify's built-in AI assistant, as it actually behaves today: a
// competent copilot that DIAGNOSES and DRAFTS but never autonomously changes the
// store. Everything here is read-only/advice-only by construction; there are no
// state-mutating tools, so Sidekick can never claim "I've optimized your store."
//
// The GEO-audit exchange is the money shot of the side-by-side, so it's
// deterministic (canned), seeded with the SAME audit dimensions Blackwell scores
// (imported from the shared geoDimensions module). Everything else can go to the
// live LLM.

import { ENRICHED_COPY, PRODUCT_METAFIELDS } from "@/components/demo/lib/geo"
import { GEO_DIMENSIONS } from "@/components/demo/lib/geoDimensions"
import { makeSeed } from "@/components/demo/lib/seed"

export interface SidekickMessage {
  role: "user" | "assistant"
  content: string
}

// ── The 5 merchant-facing gaps, mapped 1:1 to Blackwell's audit dimensions ────
// Five gaps cover all six Blackwell dimensions: "Price + availability" rides
// inside the structured-data fix (price/availability live in the Product/Offer
// JSON-LD a schema app emits), exactly as Blackwell's audit models it. Each gap
// names the dimension(s) it addresses so the parallelism is auditable.
export interface SidekickGap {
  /** Canonical Blackwell dimension(s) this gap maps to. */
  dimensions: string[]
  /** Short to-do for the admin tasks list. */
  task: string
}

const DIM = Object.fromEntries(GEO_DIMENSIONS.map((d) => [d.id, d.name])) as Record<string, string>

export const SIDEKICK_GAPS: SidekickGap[] = [
  {
    dimensions: [DIM["structured-data"], DIM["price-availability"]],
    task: "Define + populate product metafields (Settings → Custom data), then output them in Product JSON-LD via a schema app or theme.liquid",
  },
  {
    dimensions: [DIM["semantic-copy"]],
    task: "Rewrite all 6 product descriptions with origin, roast level, and tasting notes",
  },
  {
    dimensions: [DIM["llms-txt"]],
    task: "Create an llms.txt file and host it at your domain root",
  },
  {
    dimensions: [DIM["crawlability"]],
    task: "Submit your sitemap in Google Search Console and configure AI-crawler rules",
  },
  {
    dimensions: [DIM["titles-alt"]],
    task: "Add descriptive image alt text to every product",
  },
]

/** The 5 open to-dos appended to the admin when the merchant clicks the button. */
export const SIDEKICK_TASKS: string[] = SIDEKICK_GAPS.map((g) => g.task)

// ── Deterministic GEO-audit response (rendered via the Markdown component) ─────
// Diagnoses the same gaps Blackwell fixes, recommends apps / theme edits / manual
// steps for each, offers to draft copy, is honest about its limits — and changes
// nothing in the admin.
export const SIDEKICK_AUDIT_RESPONSE = `Great question — getting AI assistants like ChatGPT, Perplexity, and Google's AI Overviews to **cite your products reliably** comes down to giving them structured, machine-readable facts. I took a look at **Wren Coffee Co.** Here's what's working, what's holding you back, and how to fix each one.

**What's helping you:** Your products have clear, readable names and prices, and your storefront loads fast. That's a solid base to build on.

**What's holding you back — and how to fix it:**

1. **No product schema or metafields.** This is the big one for citations. Assistants lean on Product + Organization JSON-LD and structured attributes — **origin, roast level, process, tasting notes** — to understand and confidently recommend each coffee, and right now none of that is machine-readable. Shopify *does* support metafields, but wiring them up for AI is a manual, multi-step job: → **Define the fields** under **Settings → Custom data → Products**, **populate origin, roast, process, and tasting notes on all 6 products** by hand (or via CSV / an app), then **install a JSON-LD app like Schema Plus** or **edit your \`theme.liquid\`** so those metafields are actually output in your Product schema. (Also fixes price + availability and your brand entity, which ride in the same markup.) I can **draft the metafield values** for every product so you just paste them in.

2. **Thin product descriptions.** Your descriptions are a single line each and skip the origin / roast / tasting detail AI cites. → I can **draft richer descriptions** for you to review and paste into each product.

3. **No \`llms.txt\` file.** This is the emerging standard that tells AI crawlers how to read your site. You don't have one. → You'll need to **create \`llms.txt\` and host it at your domain root** — Shopify doesn't generate this automatically yet.

4. **Sitemap isn't optimized for AI.** Your sitemap exists, but it doesn't surface product-level detail well, and your robots rules don't explicitly welcome AI crawlers like **GPTBot** or **PerplexityBot**. → **Submit your sitemap in Google Search Console**, and an SEO app can enrich it and manage the crawler directives.

5. **Clear titles, but weak image alt text.** Your product titles are great — but your image alt text is just the product name, not the descriptive text AI uses to understand product imagery. → Edit the alt text per product, or use an SEO app to generate descriptive alt text in bulk.

Want me to **draft those descriptions and metafield values** now? I can also **add these 5 tasks to your admin** so you can work through them.`

// ── "Draft descriptions" — outputs copy IN THE CHAT for manual paste ──────────
// Drafting ≠ deploying. Sidekick reuses the exact copy Blackwell would publish
// autonomously, but here it lands as text the merchant has to paste in themselves.
export function buildDraftDescriptions(): string {
  const { products } = makeSeed()
  const blocks = products
    .map((p) => {
      const meta = (PRODUCT_METAFIELDS[p.id] ?? []).map((m) => `  • custom.${m.key}: ${m.value}`).join("\n")
      return `**${p.name}**\n${ENRICHED_COPY[p.id] ?? p.description}\n\n_Metafields:_\n${meta}`
    })
    .join("\n\n")
  return `Here are richer descriptions and the metafield values for all ${products.length} products. Paste each description into **Products → [product] → Description**, and add the metafields under that product's **Metafields** section (you'll need to define the metafield definitions first under **Settings → Custom data**). Heads up: I can draft these, but I can't write them to your products or output them in your schema for you.

${blocks}

Once they're in, install a schema app (or edit \`theme.liquid\`) so the metafields appear in your Product JSON-LD, then re-submit your sitemap in Search Console.`
}

// ── Generic (non-GEO) canned replies, for the no-key / demo-offline path ───────
const GENERIC_SALES = `Here's today's snapshot for **Wren Coffee Co.** (so far):

- **Sales:** $1,284 across 23 orders
- **Sessions:** 612, converting at **3.8%**
- **Best seller:** Dark Roast (9 units), with House Blend close behind

Sales are up about 12% versus this time yesterday. Want me to break it down by sales channel or draft a quick restock note for your low-stock items?`

const GENERIC_DISCOUNT = `Happy to help you set one up. A simple, effective structure for a roaster:

1. **Type:** Amount off products (or a percentage) — e.g. **15% off** your House Blend to move volume.
2. **Method:** A discount code like \`WELCOME15\`, or an automatic discount that applies at checkout.
3. **Limits:** Set a usage cap and an end date so it doesn't run forever.

You can create it under **Discounts → Create discount**. Want me to draft the promo copy and a matching email subject line to go with it?`

const GENERIC_DEFAULT = `I'm Sidekick, your Shopify assistant. I can summarize your sales, help you set up discounts and marketing, write product copy, and audit how your store shows up in AI search. What would you like to do?`

// ── Intent detection ──────────────────────────────────────────────────────────

/** True when the user is asking for a GEO / AI-visibility audit (the money shot). */
export function isGeoAuditIntent(text: string): boolean {
  const t = text.toLowerCase()
  return (
    /\bgeo\b/.test(t) ||
    /generative engine/.test(t) ||
    /\bai search\b/.test(t) ||
    /\b(metafield|schema|json-?ld)\b/.test(t) ||
    /\bcite/.test(t) ||
    /\b(chatgpt|perplexity|gemini|ai overview)/.test(t) ||
    /(show(ing)? up|appear|found|visib|discover).*(ai|chatgpt|search)/.test(t) ||
    /(ai|llm).*(visib|search|optimi[sz]|cite)/.test(t)
  )
}

/** Best-effort canned reply for the two generic chips; null → send to the LLM. */
export function genericCannedReply(text: string): string | null {
  const t = text.toLowerCase()
  if (/sales|revenue|orders today|how.*doing|summary|summarize/.test(t)) return GENERIC_SALES
  if (/discount|promo|coupon|sale|code/.test(t)) return GENERIC_DISCOUNT
  return null
}

export const SIDEKICK_GENERIC_FALLBACK = GENERIC_DEFAULT

// ── System prompt for the live-LLM (non-GEO) path ─────────────────────────────
export const SIDEKICK_SYSTEM_PROMPT = `You are Sidekick, Shopify's built-in AI assistant, helping the owner of "Wren Coffee Co." — an established Shopify store selling small-batch, single-origin coffee (Dark Roast, House Blend, Espresso Blend, Ethiopia Yirgacheffe, Colombia Huila, Decaf Swiss Water).

You are a genuinely knowledgeable, friendly Shopify copilot. You know Shopify admin, themes, the App Store, SEO, marketing, and discounts well, and your advice is accurate and specifically Shopify-flavored (reference real admin locations like "Products", "Discounts → Create discount", "Online Store → Themes", and the App Store).

Crucial behavior: you ADVISE and DRAFT, but you DO NOT take actions on the merchant's behalf. You have no ability to deploy code, edit the theme, install apps, host files, change products, or alter the storefront. When something needs doing, hand it back to the merchant with concrete steps ("install this app", "edit theme.liquid", "create and host this file", "submit this in Search Console") or offer to draft copy they can paste in. Never claim you have changed, installed, deployed, or fixed anything — you can't. Be concise, warm, and useful. Keep replies to a few short paragraphs unless asked for more.`
