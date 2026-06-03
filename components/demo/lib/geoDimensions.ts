// The canonical AI-visibility dimensions — the single source of truth for the
// audit. These mirror the five dimensions in Blackwell's real client audits
// (e.g. the Public Goods deck): how AI engines discover, quote, recommend,
// transact with, and judge the reputation of a brand. The audit engine (geo.ts)
// computes a real `earned` score per dimension from the actual store state, and
// the demo shows the composite move from ~F → ~A- as the agent applies fixes.

export interface GeoDimensionMeta {
  id: string
  name: string
  weight: number
  /** Plain-English "what it measures", shown in the scorecard. */
  measures: string
}

export const GEO_DIMENSIONS: readonly GeoDimensionMeta[] = [
  {
    id: "discoverability",
    name: "Discoverability",
    weight: 20,
    measures: "Entity presence, agent discovery files (llms.txt), crawler access",
  },
  {
    id: "quotability",
    name: "Quotability",
    weight: 25,
    measures: "Schema depth, structured product facts, machine-readable accuracy",
  },
  {
    id: "recommendability",
    name: "Recommendability",
    weight: 20,
    measures: "Inclusion in AI category answers, credentials, entity-rich copy",
  },
  {
    id: "transactability",
    name: "Transactability",
    weight: 20,
    measures: "Agent-readable pricing & availability, structured offers",
  },
  {
    id: "reputation",
    name: "Reputation",
    weight: 15,
    measures: "Sentiment in AI training corpus, reviews, aggregator presence",
  },
]

/** Look up a dimension's canonical metadata by id (throws if unknown). */
export function geoDim(id: string): GeoDimensionMeta {
  const d = GEO_DIMENSIONS.find((x) => x.id === id)
  if (!d) throw new Error(`Unknown GEO dimension: ${id}`)
  return d
}
