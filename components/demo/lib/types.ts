// Shared types for the Blackwell demo. The store state lives in-memory (see
// state.ts) and is the single source of truth for both the tools the agent
// calls and the dashboard cards that render it.

export interface Brand {
  name: string
  tagline: string
  url: string // display only
  description: string
}

/** A structured product fact (Shopify-style metafield) that LLMs can cite. */
export interface ProductMetafield {
  /** Snake-case key; rendered as `custom.<key>`. */
  key: string
  /** Human-readable label, e.g. "Roast level". */
  label: string
  value: string
}

export interface Product {
  id: string
  name: string
  price: number
  stock: number
  lowStockThreshold: number
  /** The thin, pre-optimization one-liner from the seed. */
  description: string
  /** Rich, entity-dense copy written by optimize_geo. Empty until then. */
  enrichedDescription?: string
  /** Structured GEO metafields written by optimize_geo. Empty until then. */
  metafields?: ProductMetafield[]
}

/** Real artifacts written by optimize_geo and served on real routes. */
export interface StorefrontArtifacts {
  llmsTxt?: string
  sitemapXml?: string
  robotsTxt?: string
}

export interface StorefrontState {
  built: boolean
  optimized: boolean
  /** True after the owner attaches product photos, while the agent waits for a confirm. */
  pendingSetup?: boolean
  artifacts: StorefrontArtifacts
}

export interface StoreState {
  brand: Brand
  products: Product[]
  storefront: StorefrontState
  /** The most recent visibility audit, so the dashboard can show before/after. */
  lastAudit?: AuditResult
  /** The audit captured immediately before the last optimize_geo run. */
  preOptimizeAudit?: AuditResult
}

export interface AuditDimension {
  name: string
  weight: number
  earned: number
  finding: string
  /** Plain-English "what it measures", shown in the scorecard. */
  measures: string
}

export interface AuditResult {
  score: number // 0-100
  /** Letter grade derived from the score (A+ … F), like the client audit decks. */
  grade: string
  dimensions: AuditDimension[]
  summary: string
}

/** Serializable view handed to the client dashboard. */
export interface StateSnapshot {
  brand: Brand
  products: Product[]
  storefront: {
    built: boolean
    optimized: boolean
    url: string
    storeHref: string
  }
  audit?: AuditResult
  previousScore?: number
}
