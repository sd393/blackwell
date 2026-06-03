// The canonical list of GEO / AI-visibility audit dimensions. This is the single
// source of truth shared by BOTH sides of the demo:
//   • Blackwell's audit engine (geo.ts) computes a real `earned` score per
//     dimension and animates it from ~27 → ~88 as it executes fixes.
//   • Shopify's Sidekick (components/shopify/lib/sidekick.ts) diagnoses the exact
//     same gaps but hands every fix back to the merchant.
// Keeping names + weights here means the two sides line up 1:1 by construction —
// change a dimension once and both the autopilot and the copilot stay in sync.

export interface GeoDimensionMeta {
  id: string
  name: string
  weight: number
}

export const GEO_DIMENSIONS: readonly GeoDimensionMeta[] = [
  { id: "structured-data", name: "Structured data", weight: 25 },
  { id: "llms-txt", name: "llms.txt", weight: 20 },
  { id: "semantic-copy", name: "Semantic product copy", weight: 20 },
  { id: "price-availability", name: "Price + availability", weight: 15 },
  { id: "crawlability", name: "Crawlability", weight: 10 },
  { id: "titles-alt", name: "Titles + alt text", weight: 10 },
]

/** Look up a dimension's canonical name + weight by id (throws if unknown). */
export function geoDim(id: string): GeoDimensionMeta {
  const d = GEO_DIMENSIONS.find((x) => x.id === id)
  if (!d) throw new Error(`Unknown GEO dimension: ${id}`)
  return d
}
