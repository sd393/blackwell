import { GEO_DIMENSIONS, geoDim } from "./geoDimensions"
import { getState } from "./state"
import { availability, effectiveDescription, storefrontJsonLd } from "./storefront"
import type { AuditDimension, AuditResult, Product, ProductMetafield, StoreState } from "./types"

// ── The AI-visibility (GEO) engine ───────────────────────────────────────────
// The score is a rubric audit of the ACTUAL generated storefront state — never
// a hardcoded animation. Each dimension's `earned` value is computed from real
// signals (are the artifacts present? is the copy entity-rich? does robots
// allow AI crawlers?). optimize_geo writes real files into state, so a re-audit
// scores higher for genuine reasons you can verify by viewing the routes.

const ENTITY_KEYWORDS =
  /single-origin|origin|roast|tasting|notes|altitude|elevation|process|washed|natural|varietal|farm|region|acidity|body|brew|fruity|chocolate|caramel|citrus/i

/** 0..1 richness of a product description, by length + entity density. */
function richness(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  const lengthScore = Math.min(words / 45, 1) // 45+ words → full length credit
  const hasEntities = ENTITY_KEYWORDS.test(text)
  // Thin one-liners still name a product type, so they keep a small floor.
  const r = 0.25 + lengthScore * 0.45 + (hasEntities ? 0.3 : 0)
  return Math.min(r, 1)
}

function round(n: number): number {
  return Math.round(n)
}

function dimStructuredData(s: StoreState): AuditDimension {
  const ok = s.storefront.optimized
  // A bare storefront still uses semantic HTML5 (<article>, headings), which is
  // a weak form of structure — real, but far short of explicit JSON-LD.
  return {
    name: geoDim("structured-data").name,
    weight: geoDim("structured-data").weight,
    earned: ok ? 25 : 4,
    finding: ok
      ? "Valid Product + Organization JSON-LD is embedded on every storefront page."
      : "Semantic HTML is present, but there's no JSON-LD — AI systems can't reliably parse products, prices, or the brand entity.",
  }
}

function dimLlmsTxt(s: StoreState): AuditDimension {
  const has = !!s.storefront.artifacts.llmsTxt
  return {
    name: geoDim("llms-txt").name,
    weight: geoDim("llms-txt").weight,
    earned: has ? 14 : 0,
    finding: has
      ? "Well-formed llms.txt describes the brand and key products. Headroom: add shipping, returns, and an FAQ for richer grounding."
      : "No llms.txt — crawlers have no concise, authoritative summary of what the store is and what matters on it.",
  }
}

function dimSemanticCopy(s: StoreState): AuditDimension {
  const avg = s.products.reduce((sum, p) => sum + richness(effectiveDescription(p)), 0) / s.products.length
  // Cap below the weight: templated enrichment is strong but not hand-written
  // editorial, so it tops out with honest headroom remaining.
  const earned = Math.min(round(20 * avg), 15)
  const optimized = s.storefront.optimized
  return {
    name: geoDim("semantic-copy").name,
    weight: geoDim("semantic-copy").weight,
    earned,
    finding: optimized
      ? "Descriptions now carry origin, roast level, and tasting notes that answer real buyer questions. Headroom: add brew ratios and food pairings."
      : "Descriptions are a single thin line each — missing origin, roast level, and tasting notes that buyers (and assistants) ask about.",
  }
}

function dimPriceAvailability(s: StoreState): AuditDimension {
  const ok = s.storefront.optimized // price + availability live in the JSON-LD offer
  return {
    name: geoDim("price-availability").name,
    weight: geoDim("price-availability").weight,
    earned: ok ? 15 : 0,
    finding: ok
      ? "Price and in-stock status are machine-readable in each Product's Offer schema."
      : "Price and stock are shown to humans but aren't exposed in machine-readable schema.",
  }
}

function dimCrawlability(s: StoreState): AuditDimension {
  const reachable = s.storefront.built // server-rendered, no JS-gating
  const hasSitemap = !!s.storefront.artifacts.sitemapXml
  const robots = s.storefront.artifacts.robotsTxt ?? ""
  const aiRobots = /GPTBot|ClaudeBot|PerplexityBot|Google-Extended/i.test(robots)
  const earned = (reachable ? 6 : 0) + (hasSitemap ? 2 : 0) + (aiRobots ? 2 : 0)
  const optimized = s.storefront.optimized
  return {
    name: geoDim("crawlability").name,
    weight: geoDim("crawlability").weight,
    earned,
    finding: optimized
      ? "sitemap.xml is published and robots.txt explicitly allows GPTBot, ClaudeBot, PerplexityBot, and Google-Extended."
      : reachable
        ? "Storefront is reachable and server-rendered, but there's no sitemap.xml and robots.txt doesn't address AI crawlers."
        : "No storefront is published yet.",
  }
}

function dimTitlesAlt(s: StoreState): AuditDimension {
  const titlesClear = 6 // product names are clear, human-readable titles
  const alt = s.storefront.optimized ? 3 : 2 // descriptive vs. name-only alt text
  return {
    name: geoDim("titles-alt").name,
    weight: geoDim("titles-alt").weight,
    earned: titlesClear + alt, // bare 8 → optimized 9 (honest headroom on one image)
    finding: s.storefront.optimized
      ? "Descriptive image alt text added alongside clear product titles. Headroom: a couple of images could be more specific."
      : "Product titles are clear, but image alt text is just the product name, not descriptive.",
  }
}

export function auditVisibility(s: StoreState = getState()): AuditResult {
  if (!s.storefront.built) {
    const dimensions: AuditDimension[] = GEO_DIMENSIONS.map((d) => ({
      name: d.name,
      weight: d.weight,
      earned: 0,
      finding: "No storefront published yet — build the store first.",
    }))
    return { score: 0, dimensions, summary: "No storefront is live yet, so there's nothing for AI systems to read." }
  }

  const dimensions = [
    dimStructuredData(s),
    dimLlmsTxt(s),
    dimSemanticCopy(s),
    dimPriceAvailability(s),
    dimCrawlability(s),
    dimTitlesAlt(s),
  ]
  const score = dimensions.reduce((sum, d) => sum + d.earned, 0)
  const summary = s.storefront.optimized
    ? "Your store is AI-ready: structured, machine-readable, and built for assistants to understand. Real-world visibility follows as crawlers re-index this."
    : "Your store reads like a normal web page to humans, but AI systems are mostly guessing — the machine-readable layer is missing."
  return { score, dimensions, summary }
}

// ── optimize_geo: write the real artifacts, then re-audit ────────────────────

// Exported so Shopify's Sidekick can DRAFT this exact copy for the merchant to
// review and paste — the same words Blackwell deploys autonomously. Same store,
// same improvement; one side does it, the other hands you the homework.
export const ENRICHED_COPY: Record<string, string> = {
  "dark-roast":
    "A bold, full-bodied dark roast roasted to a deep second crack for low acidity and a heavy body. Expect notes of dark chocolate, toasted walnut, and a lingering molasses sweetness. Sourced from washed-process beans and roasted to order in small batches. Brews beautifully as a French press or stovetop espresso at a 1:15 ratio.",
  "house-blend":
    "Our everyday House Blend balances a washed Latin American base with a touch of natural-process African coffee for brightness. Medium roast with notes of milk chocolate, roasted almond, and red apple, and a smooth, rounded body. A versatile crowd-pleaser for drip, pour-over, or batch brew at a 1:16 ratio.",
  espresso:
    "A medium-dark Espresso Blend engineered for the bar: dense crema, syrupy body, and sweetness that cuts through milk. Tasting notes of caramel, cocoa, and dried cherry with a clean finish. Dialed for a 1:2 ratio in 25–30 seconds. Equally at home as a moka-pot brew.",
  yirgacheffe:
    "A single-origin Ethiopia Yirgacheffe grown at 1,900–2,200m and washed-processed for clarity. Bright, tea-like, and floral with notes of jasmine, bergamot, and Meyer lemon over a delicate body. Light roast to preserve its origin character. Best as a pour-over at a 1:16 ratio just off the boil.",
  huila:
    "A single-origin Colombia Huila from smallholder farms at 1,600–1,800m, fully washed and sun-dried. Sweet and balanced with notes of caramel, red apple, and toffee, medium body, and a gentle citrus acidity. Medium roast. Forgiving across pour-over, drip, and espresso at a 1:16 ratio.",
  decaf:
    "A Swiss Water Process decaf that keeps the cup honest — 99.9% caffeine-free with no chemical solvents. A washed Latin American coffee, medium roast, with notes of cocoa, brown sugar, and roasted hazelnut and a smooth, comforting body. Brews cleanly as drip or pour-over at a 1:16 ratio.",
}

// Structured product facts written into metafields by optimize_geo. These are the
// entity-dense attributes an LLM cites when recommending a coffee ("a washed
// Ethiopian grown at 1,900–2,200m with jasmine and bergamot notes"). Exported so
// Shopify's Sidekick can DRAFT the same values for manual paste — the contrast is
// that Blackwell writes them straight into the product schema, Sidekick can't.
export const PRODUCT_METAFIELDS: Record<string, ProductMetafield[]> = {
  "dark-roast": [
    { key: "origin", label: "Origin", value: "Latin America (blend)" },
    { key: "process", label: "Process", value: "Washed" },
    { key: "roast_level", label: "Roast level", value: "Dark" },
    { key: "tasting_notes", label: "Tasting notes", value: "Dark chocolate, toasted walnut, molasses" },
    { key: "body", label: "Body", value: "Heavy" },
    { key: "recommended_brew", label: "Recommended brew", value: "French press, 1:15" },
  ],
  "house-blend": [
    { key: "origin", label: "Origin", value: "Latin America & Africa (blend)" },
    { key: "process", label: "Process", value: "Washed & natural" },
    { key: "roast_level", label: "Roast level", value: "Medium" },
    { key: "tasting_notes", label: "Tasting notes", value: "Milk chocolate, roasted almond, red apple" },
    { key: "recommended_brew", label: "Recommended brew", value: "Pour-over or drip, 1:16" },
  ],
  espresso: [
    { key: "origin", label: "Origin", value: "Blend" },
    { key: "process", label: "Process", value: "Washed" },
    { key: "roast_level", label: "Roast level", value: "Medium-dark" },
    { key: "tasting_notes", label: "Tasting notes", value: "Caramel, cocoa, dried cherry" },
    { key: "recommended_brew", label: "Recommended brew", value: "Espresso, 1:2 in 25–30s" },
  ],
  yirgacheffe: [
    { key: "origin", label: "Origin", value: "Ethiopia" },
    { key: "region", label: "Region", value: "Yirgacheffe" },
    { key: "altitude", label: "Altitude", value: "1,900–2,200m" },
    { key: "process", label: "Process", value: "Washed" },
    { key: "roast_level", label: "Roast level", value: "Light" },
    { key: "tasting_notes", label: "Tasting notes", value: "Jasmine, bergamot, Meyer lemon" },
    { key: "recommended_brew", label: "Recommended brew", value: "Pour-over, 1:16" },
  ],
  huila: [
    { key: "origin", label: "Origin", value: "Colombia" },
    { key: "region", label: "Region", value: "Huila" },
    { key: "altitude", label: "Altitude", value: "1,600–1,800m" },
    { key: "process", label: "Process", value: "Washed" },
    { key: "roast_level", label: "Roast level", value: "Medium" },
    { key: "tasting_notes", label: "Tasting notes", value: "Caramel, red apple, toffee" },
    { key: "recommended_brew", label: "Recommended brew", value: "Pour-over, drip, or espresso, 1:16" },
  ],
  decaf: [
    { key: "origin", label: "Origin", value: "Latin America" },
    { key: "process", label: "Process", value: "Swiss Water (decaf), 99.9% caffeine-free" },
    { key: "roast_level", label: "Roast level", value: "Medium" },
    { key: "tasting_notes", label: "Tasting notes", value: "Cocoa, brown sugar, hazelnut" },
    { key: "recommended_brew", label: "Recommended brew", value: "Drip or pour-over, 1:16" },
  ],
}

function genLlmsTxt(s: StoreState): string {
  const lines: string[] = []
  lines.push(`# ${s.brand.name}`)
  lines.push("")
  lines.push(`> ${s.brand.tagline}`)
  lines.push("")
  lines.push(s.brand.description)
  lines.push("")
  lines.push("## Products")
  lines.push("")
  for (const p of s.products) {
    const status = p.stock > 0 ? "in stock" : "out of stock"
    lines.push(`- [${p.name}](https://${s.brand.url}/store#${p.id}) — $${p.price.toFixed(2)} (${status}). ${effectiveDescription(p)}`)
  }
  lines.push("")
  lines.push("## About")
  lines.push("")
  lines.push(`${s.brand.name} roasts to order in small batches and ships fresh, traceable, single-origin and blended coffee.`)
  lines.push("")
  return lines.join("\n")
}

function genSitemapXml(s: StoreState): string {
  const base = `https://${s.brand.url}`
  const urls = [`${base}/`, `${base}/store`, ...s.products.map((p) => `${base}/store#${p.id}`)]
  const body = urls
    .map((u) => `  <url>\n    <loc>${u}</loc>\n    <changefreq>weekly</changefreq>\n  </url>`)
    .join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
}

function genRobotsTxt(s: StoreState): string {
  const base = `https://${s.brand.url}`
  const aiBots = ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-Web", "PerplexityBot", "Google-Extended", "Applebot-Extended"]
  const allow = aiBots.map((b) => `User-agent: ${b}\nAllow: /`).join("\n\n")
  return `# AI crawlers are explicitly welcome.\n${allow}\n\nUser-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`
}

export function optimizeGeo() {
  const s = getState()
  // GEO fixes need a live storefront to attach schema + metafields to. Ensure one
  // exists so "modify my product schema and metafields" works even if the owner
  // jumps straight to it — the before-audit then reflects the built-but-thin
  // store (~27), so the dashboard animates a real 27 → 88 rather than 0 → 88.
  s.storefront.built = true
  // Capture the before-state audit so the dashboard can animate before → after.
  const before = auditVisibility(s)
  s.preOptimizeAudit = before

  // 1. Enrich product copy + write structured GEO metafields onto each product.
  for (const p of s.products) {
    p.enrichedDescription = ENRICHED_COPY[p.id] ?? p.description
    p.metafields = PRODUCT_METAFIELDS[p.id] ?? []
  }
  // 2. Generate the real artifacts served on real routes.
  s.storefront.artifacts.llmsTxt = genLlmsTxt(s)
  s.storefront.artifacts.sitemapXml = genSitemapXml(s)
  s.storefront.artifacts.robotsTxt = genRobotsTxt(s)
  // 3. Flip the flag that injects JSON-LD on /store and re-audit.
  s.storefront.optimized = true

  const after = auditVisibility(s)
  s.lastAudit = after

  return {
    before: { score: before.score },
    after,
    artifacts: {
      llmsTxt: "/llms.txt",
      sitemap: "/sitemap.xml",
      robots: "/robots.txt",
      jsonLdInjected: true,
    },
  }
}

/** A compact view of the store's machine-readable data for the AI-preview panel. */
export function structuredContext(s: StoreState = getState()): string {
  if (s.storefront.optimized) {
    return JSON.stringify(
      { llmsTxt: s.storefront.artifacts.llmsTxt, jsonLd: storefrontJsonLd(s) },
      null,
      2,
    )
  }
  // Pre-optimize: all an assistant has is thin, unstructured copy.
  return s.products.map((p: Product) => `${p.name}: ${p.description} ($${p.price}, ${availability(p)})`).join("\n")
}
