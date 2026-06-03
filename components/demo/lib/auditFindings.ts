// The substantive audit findings for Wren Coffee Co., modeled on Blackwell's real
// client audit decks (e.g. the Public Goods deck): each finding names a specific
// problem, what AI does with it today, the business impact, and the fix. These are
// what the audit report and the dashboard audit widget surface — not just a score.

export interface AuditFinding {
  id: string
  /** Worst-first ordering uses this. */
  severity: "Critical" | "High" | "Medium"
  /** Which scored dimension it maps to. */
  dimension: string
  /** The problem headline. */
  title: string
  /** What AI engines do with this today (the evidence / impact). */
  today: string
  /** The remediation Blackwell applies (or, for reputation, the ongoing work). */
  fix: string
  /** False when the fix is structural and applied by optimize_geo; true when it is
   *  ongoing off-site work that a one-time enrichment can't fully close. */
  ongoing?: boolean
}

export const AUDIT_FINDINGS: AuditFinding[] = [
  {
    id: "category-absence",
    severity: "Critical",
    dimension: "Recommendability",
    title: "Absent from every \"best coffee\" answer we ran",
    today:
      "Asked for the best single-origin or small-batch coffee, ChatGPT and Perplexity name other roasters and never surface Wren. The brand sits in zero AI consideration sets, so the funnel closes before it opens.",
    fix: "Entity-dense copy and structured attributes (origin, roast, process, tasting notes) give assistants concrete reasons to surface and compare these coffees in category answers.",
  },
  {
    id: "price-invisible",
    severity: "Critical",
    dimension: "Transactability",
    title: "Prices and stock are invisible to shopping agents",
    today:
      "Price and availability are painted for humans only. An agent reading the page can't tell what a bag costs or whether it's in stock, so Wren is skipped in agent-driven checkout and head-to-head comparisons.",
    fix: "Every product now exposes price and in-stock status inside a machine-readable Product and Offer schema that agents can parse without rendering the page.",
  },
  {
    id: "thin-pdp",
    severity: "High",
    dimension: "Quotability",
    title: "Product pages are one thin line each",
    today:
      "\"A bold dark roast.\" is all an assistant has to work with. No origin, roast level, process, or tasting notes, the exact facts buyers and AI ask about, so nothing specific can be quoted or cited.",
    fix: "Each product rewritten with rich copy plus structured metafields: origin, region, altitude, process, roast level, tasting notes, and recommended brew.",
  },
  {
    id: "no-crawl-map",
    severity: "High",
    dimension: "Discoverability",
    title: "Crawlers have no map of the store",
    today:
      "No llms.txt, no sitemap, and a robots.txt that says nothing about AI crawlers. GPTBot, ClaudeBot, and PerplexityBot have to guess what the store is and which pages matter.",
    fix: "Published llms.txt and sitemap.xml, and a robots.txt that explicitly welcomes the major AI crawlers and points them at the sitemap.",
  },
  {
    id: "no-entity",
    severity: "Medium",
    dimension: "Discoverability",
    title: "No brand entity for AI to anchor to",
    today:
      "There's no Organization schema and no consistent entity, so assistants can't reliably identify Wren as a brand or attach its products, prices, and facts to one identity.",
    fix: "Organization JSON-LD and a consistent brand entity across the storefront and llms.txt give assistants something stable to anchor to.",
  },
  {
    id: "reputation",
    severity: "Medium",
    dimension: "Reputation",
    title: "Almost no reputation signal",
    today:
      "No structured reviews, ratings, or review-aggregator presence for AI to weigh. Even a well-structured store struggles to be recommended without third-party trust signals.",
    fix: "Ongoing work, not a one-time change: building a review corpus and aggregator presence AI engines actually read. This is the biggest remaining lever after the structural fixes.",
    ongoing: true,
  },
]

const ORDER = { Critical: 0, High: 1, Medium: 2 } as const

/** Findings worst-first, the way the report and widget present them. */
export function findingsBySeverity(): AuditFinding[] {
  return [...AUDIT_FINDINGS].sort((a, b) => ORDER[a.severity] - ORDER[b.severity])
}
