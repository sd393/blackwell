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

/** Letter grade from a 0-100 score — same bands as the Blackwell audit decks. */
export function gradeFor(score: number): string {
  if (score >= 93) return "A"
  if (score >= 90) return "A-"
  if (score >= 87) return "B+"
  if (score >= 83) return "B"
  if (score >= 80) return "B-"
  if (score >= 73) return "C+"
  if (score >= 67) return "C"
  if (score >= 60) return "C-"
  if (score >= 50) return "D"
  return "F"
}

// Each dimension's earned score is computed from REAL state signals (built flag,
// published artifacts, product metafields, copy richness) — never hardcoded — so
// a re-audit after optimize_geo rises for genuine, verifiable reasons.

function dimDiscoverability(s: StoreState): AuditDimension {
  const meta = geoDim("discoverability")
  const built = s.storefront.built
  const hasLlms = !!s.storefront.artifacts.llmsTxt
  const hasSitemap = !!s.storefront.artifacts.sitemapXml
  const aiRobots = /GPTBot|ClaudeBot|PerplexityBot|Google-Extended/i.test(s.storefront.artifacts.robotsTxt ?? "")
  const earned = (built ? 7 : 0) + (hasLlms ? 5 : 0) + (hasSitemap ? 4 : 0) + (aiRobots ? 4 : 0)
  return {
    name: meta.name, weight: meta.weight, measures: meta.measures, earned,
    finding: s.storefront.optimized
      ? "llms.txt, sitemap.xml, and an AI-friendly robots.txt are live. GPTBot, ClaudeBot, and PerplexityBot are explicitly welcomed and handed a map of the store."
      : "The storefront is reachable, but there's no llms.txt, no sitemap, and robots.txt doesn't address AI crawlers, so assistants have to guess what this store even is.",
  }
}

function dimQuotability(s: StoreState): AuditDimension {
  const meta = geoDim("quotability")
  const optimized = s.storefront.optimized
  const metaFielded = s.products.some((p) => (p.metafields?.length ?? 0) > 0)
  const avgRich = s.products.reduce((sum, p) => sum + richness(effectiveDescription(p)), 0) / Math.max(1, s.products.length)
  const earned = Math.min(round(7 * avgRich) + (optimized ? 10 : 0) + (metaFielded ? 7 : 0), meta.weight)
  return {
    name: meta.name, weight: meta.weight, measures: meta.measures, earned,
    finding: optimized
      ? "Product + Organization JSON-LD is embedded, and structured metafields (origin, roast, process, tasting notes) make every product fact machine-readable and quotable."
      : "No JSON-LD and no metafields, so prices, origin, and roast aren't machine-readable and an assistant can't quote a single specific fact about a product.",
  }
}

function dimRecommendability(s: StoreState): AuditDimension {
  const meta = geoDim("recommendability")
  const optimized = s.storefront.optimized
  const metaFielded = s.products.some((p) => (p.metafields?.length ?? 0) > 0)
  const earned = (s.storefront.built ? 4 : 0) + (optimized ? 11 : 0) + (metaFielded ? 3 : 0)
  return {
    name: meta.name, weight: meta.weight, measures: meta.measures, earned,
    finding: optimized
      ? "Entity-dense copy and structured attributes give assistants concrete reasons to surface these coffees in category answers. Headroom: third-party credentials and listicle presence."
      : "Nothing here for an assistant to cite when someone asks for the best single-origin coffee. No attributes, no credentials, so the brand never makes the shortlist.",
  }
}

function dimTransactability(s: StoreState): AuditDimension {
  const meta = geoDim("transactability")
  const optimized = s.storefront.optimized
  const metaFielded = s.products.some((p) => (p.metafields?.length ?? 0) > 0)
  const earned = (s.storefront.built ? 5 : 0) + (optimized ? 11 : 0) + (metaFielded ? 3 : 0)
  return {
    name: meta.name, weight: meta.weight, measures: meta.measures, earned,
    finding: optimized
      ? "Each product exposes price and in-stock status inside a structured Offer, so a shopping agent can read availability and pricing without rendering the page."
      : "Price and stock are only shown to humans, so a shopping agent can't read what's in stock or what it costs. The store is invisible to agentic checkout.",
  }
}

function dimReputation(s: StoreState): AuditDimension {
  const meta = geoDim("reputation")
  const optimized = s.storefront.optimized
  const earned = (s.storefront.built ? 5 : 0) + (optimized ? 4 : 0)
  return {
    name: meta.name, weight: meta.weight, measures: meta.measures, earned,
    finding: optimized
      ? "A consistent brand entity (Organization schema + llms.txt) gives assistants something to anchor to. The biggest lever now is review and aggregator work, which is ongoing rather than a one-time fix."
      : "No structured reviews, ratings, or aggregator presence for AI to weigh, so the brand has almost no reputation signal an assistant can read.",
  }
}

export function auditVisibility(s: StoreState = getState()): AuditResult {
  if (!s.storefront.built) {
    const dimensions: AuditDimension[] = GEO_DIMENSIONS.map((d) => ({
      name: d.name,
      weight: d.weight,
      measures: d.measures,
      earned: 0,
      finding: "No storefront published yet. Build the store first.",
    }))
    return { score: 0, grade: gradeFor(0), dimensions, summary: "No storefront is live yet, so there's nothing for AI systems to read." }
  }

  const dimensions = [
    dimDiscoverability(s),
    dimQuotability(s),
    dimRecommendability(s),
    dimTransactability(s),
    dimReputation(s),
  ]
  const score = dimensions.reduce((sum, d) => sum + d.earned, 0)
  const summary = s.storefront.optimized
    ? "AI-ready: discoverable, quotable, and agent-transactable. Reputation is the remaining lever, and it compounds as crawlers re-index the new structured layer."
    : "The store reads like a normal web page to humans, but AI engines are mostly guessing. The machine-readable layer that drives discovery, quoting, and agentic checkout is missing."
  return { score, grade: gradeFor(score), dimensions, summary }
}

// ── optimize_geo: write the real artifacts, then re-audit ────────────────────

// Rich, entity-dense product copy Blackwell writes during optimize_geo — the same
// words shown in the static demo's before → after. Keyed by product id.
export const ENRICHED_COPY: Record<string, string> = {
  "dark-roast":
    "A bold, full-bodied dark roast roasted to a deep second crack for low acidity and a heavy body. Expect notes of dark chocolate, toasted walnut, and a lingering molasses sweetness. Sourced from washed-process beans and roasted to order in small batches. Brews beautifully as a French press or stovetop espresso at a 1:15 ratio.",
  "house-blend":
    "Our everyday House Blend balances a washed Latin American base with a touch of natural-process African coffee for brightness. Medium roast with notes of milk chocolate, roasted almond, and red apple, and a smooth, rounded body. A versatile crowd-pleaser for drip, pour-over, or batch brew at a 1:16 ratio.",
  espresso:
    "A medium-dark Espresso Blend engineered for the bar: dense crema, syrupy body, and sweetness that cuts through milk. Tasting notes of caramel, cocoa, and dried cherry with a clean finish. Dialed for a 1:2 ratio in 25-30 seconds. Equally at home as a moka-pot brew.",
  yirgacheffe:
    "A single-origin Ethiopia Yirgacheffe grown at 1,900-2,200m and washed-processed for clarity. Bright, tea-like, and floral with notes of jasmine, bergamot, and Meyer lemon over a delicate body. Light roast to preserve its origin character. Best as a pour-over at a 1:16 ratio just off the boil.",
  huila:
    "A single-origin Colombia Huila from smallholder farms at 1,600-1,800m, fully washed and sun-dried. Sweet and balanced with notes of caramel, red apple, and toffee, medium body, and a gentle citrus acidity. Medium roast. Forgiving across pour-over, drip, and espresso at a 1:16 ratio.",
  decaf:
    "A Swiss Water Process decaf that keeps the cup honest, 99.9% caffeine-free with no chemical solvents. A washed Latin American coffee, medium roast, with notes of cocoa, brown sugar, and roasted hazelnut and a smooth, comforting body. Brews cleanly as drip or pour-over at a 1:16 ratio.",
}

// Structured product facts written into metafields by optimize_geo. These are the
// entity-dense attributes an LLM cites when recommending a coffee ("a washed
// Ethiopian grown at 1,900-2,200m with jasmine and bergamot notes"), written
// straight into the product schema.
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
    { key: "recommended_brew", label: "Recommended brew", value: "Espresso, 1:2 in 25-30s" },
  ],
  yirgacheffe: [
    { key: "origin", label: "Origin", value: "Ethiopia" },
    { key: "region", label: "Region", value: "Yirgacheffe" },
    { key: "altitude", label: "Altitude", value: "1,900-2,200m" },
    { key: "process", label: "Process", value: "Washed" },
    { key: "roast_level", label: "Roast level", value: "Light" },
    { key: "tasting_notes", label: "Tasting notes", value: "Jasmine, bergamot, Meyer lemon" },
    { key: "recommended_brew", label: "Recommended brew", value: "Pour-over, 1:16" },
  ],
  huila: [
    { key: "origin", label: "Origin", value: "Colombia" },
    { key: "region", label: "Region", value: "Huila" },
    { key: "altitude", label: "Altitude", value: "1,600-1,800m" },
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
    lines.push(`- [${p.name}](https://${s.brand.url}/store#${p.id}): $${p.price.toFixed(2)} (${status}). ${effectiveDescription(p)}`)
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

// The pure GEO write: enrich copy, write metafields, generate the real artifacts,
// and flip the optimized flag. Operates on whatever state you hand it — the live
// store (via optimizeGeo) or a throwaway clone (the static demo's before → after).
export function applyGeoOptimization(s: StoreState): void {
  // 1. Enrich product copy + write structured GEO metafields onto each product.
  for (const p of s.products) {
    p.enrichedDescription = ENRICHED_COPY[p.id] ?? p.description
    p.metafields = PRODUCT_METAFIELDS[p.id] ?? []
  }
  // 2. Generate the real artifacts served on real routes.
  s.storefront.artifacts.llmsTxt = genLlmsTxt(s)
  s.storefront.artifacts.sitemapXml = genSitemapXml(s)
  s.storefront.artifacts.robotsTxt = genRobotsTxt(s)
  // 3. Flip the flag that injects JSON-LD on /store.
  s.storefront.optimized = true
}

// Enrich product data: rewrite copy, write structured metafields, and publish the
// machine-readable artifacts. Deliberately does NOT run the audit. The
// AI-visibility audit is a separate step the owner runs last, so it scores the
// already-enriched store. Force-builds first so it works even if called directly.
export function optimizeGeo() {
  const s = getState()
  s.storefront.built = true
  applyGeoOptimization(s)
  return {
    productsEnriched: s.products.length,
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
