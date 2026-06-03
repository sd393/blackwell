# GEO / AI-Visibility Engine

The GEO engine scores a store on how well AI assistants can discover, quote, recommend, transact with, and judge it, and it scores the *actual* store state, not a canned animation.

## What it is (and isn't)

The "GEO" (Generative Engine Optimization) engine is the center of the demo. When the agent runs `get_visibility`, it audits the real in-memory store: are the discovery files present? Is the product copy entity-rich? Does `robots.txt` welcome AI crawlers? Are there structured metafields? Every dimension's earned points come from those signals.

It is a rubric audit, not a hardcoded number. The rubric mirrors Blackwell's real client audit decks (e.g. the Public Goods deck): five weighted dimensions, a 0-100 composite, and a letter grade.

There are two separate steps, and this separation matters:

- `optimize_geo` **enriches only**. It writes real artifacts and structured data into state and flips the `optimized` flag. It does NOT run the audit.
- `get_visibility` **audits only**. It computes the score from current state and is the only thing that sets `lastAudit`, which is what the scorecard renders.

So in the guided flow the audit is the finale, run after the store is already enriched and restocked. Because the store is enriched by then, that audit scores ~90, grade A-. The score is high for genuine reasons you can verify by opening the routes (`/llms.txt`, `/sitemap.xml`, `/robots.txt`) or viewing source on `/store`.

The whole engine lives in `components/demo/lib/geo.ts`, with the dimension definitions in `components/demo/lib/geoDimensions.ts` and the JSON-LD builders in `components/demo/lib/storefront.ts`.

The honest caveat the code keeps making: writing these artifacts makes a store *machine-readable today*; real-world visibility in ChatGPT, Claude, and Perplexity follows over time as those crawlers re-index the new structured layer. The audit summary says exactly this, "it compounds as crawlers re-index the new structured layer" (`geo.ts:136`).

## The five dimensions

The canonical dimensions are the single source of truth in `geoDimensions.ts`. Weights sum to 100.

| Dimension | Weight | What it measures |
|---|---:|---|
| Discoverability | 20 | Entity presence, agent discovery files (llms.txt), crawler access |
| Quotability | 25 | Schema depth, structured product facts, machine-readable accuracy |
| Recommendability | 20 | Inclusion in AI category answers, credentials, entity-rich copy |
| Transactability | 20 | Agent-readable pricing & availability, structured offers |
| Reputation | 15 | Sentiment in AI training corpus, reviews, aggregator presence |

`geoDim(id)` (`geoDimensions.ts:50`) looks up a dimension's metadata by id and throws on an unknown id, so the audit functions can't silently drift from the canonical weights.

## How each dimension is scored

Each `dim*` function in `geo.ts` reads `StoreState` and returns an `AuditDimension` with an `earned` value (capped at the dimension's weight) plus a plain-English `finding` that differs pre- and post-optimize. The signals it reads:

- `s.storefront.built` is the storefront published (flipped by `build_storefront`)
- `s.storefront.optimized` have the GEO fixes been applied (flipped by `optimize_geo`)
- `s.storefront.artifacts.{llmsTxt,sitemapXml,robotsTxt}` the generated discovery files
- `p.metafields` structured product facts written during optimize
- copy richness length plus entity density of each product's effective description

### Copy richness

`richness(text)` (`geo.ts:17`) turns a description into a 0..1 score:

```
r = 0.25 (floor) + min(words/45, 1) * 0.45 + (hasEntities ? 0.3 : 0)
```

`hasEntities` is a regex test for coffee-domain terms (`origin`, `roast`, `tasting`, `notes`, `altitude`, `washed`, `chocolate`, `caramel`, ...). A thin one-liner keeps the 0.25 floor; a 45+ word, entity-dense paragraph approaches 1.0. The seed descriptions ("A bold dark roast.") average ~0.43; the enriched copy averages ~1.0.

### Discoverability (max 20) `geo.ts:48`

```
earned = (built ? 7 : 0) + (hasLlms ? 5 : 0) + (hasSitemap ? 4 : 0) + (aiRobots ? 4 : 0)
```

`aiRobots` is true when the stored `robots.txt` mentions `GPTBot|ClaudeBot|PerplexityBot|Google-Extended`. Pre-optimize there's no `llms.txt`, no sitemap, and a plain `robots.txt`, so only the `built` 7 lands. Optimized, all four pieces land for 20/20.

### Quotability (max 25) `geo.ts:63`

```
earned = min( round(7 * avgRichness) + (optimized ? 10 : 0) + (metaFielded ? 7 : 0), 25 )
```

`avgRichness` is the mean `richness()` across all products. `metaFielded` is true if any product has metafields. The 10 (JSON-LD embedded) and 7 (structured metafields) only land once optimized. Optimized, `round(7 * ~1.0)` is 7, so 7 + 10 + 7 = 24/25.

### Recommendability (max 20) `geo.ts:77`

```
earned = (built ? 4 : 0) + (optimized ? 11 : 0) + (metaFielded ? 3 : 0)
```

Optimized: 4 + 11 + 3 = 18/20.

### Transactability (max 20) `geo.ts:90`

```
earned = (built ? 5 : 0) + (optimized ? 11 : 0) + (metaFielded ? 3 : 0)
```

The optimized state exposes price and in-stock status inside a structured `Offer` (via `productJsonLd`), which is what a shopping agent reads. Optimized: 5 + 11 + 3 = 19/20.

### Reputation (max 15) `geo.ts:103`

```
earned = (built ? 5 : 0) + (optimized ? 4 : 0)
```

Reputation is intentionally the weakest mover. The finding says so: review-corpus and aggregator work is "ongoing, not a one-time fix." Even fully optimized, this dimension caps at 9/15, the demo doesn't pretend a code change buys you third-party reviews.

## Letter grades `gradeFor`

`gradeFor(score)` (`geo.ts:31`) maps the 0-100 composite to a letter, using the same bands as the Blackwell audit decks:

| Score | Grade |
|---|---|
| 93+ | A |
| 90-92 | A- |
| 87-89 | B+ |
| 83-86 | B |
| 80-82 | B- |
| 73-79 | C+ |
| 67-72 | C |
| 60-66 | C- |
| 50-59 | D |
| < 50 | F |

## `auditVisibility` running the audit

`auditVisibility(s)` (`geo.ts:115`) is the entry point. If the storefront isn't built, it short-circuits: every dimension is 0, the score is 0, and the summary says nothing is live yet. Otherwise it runs all five `dim*` functions, sums their `earned` values into `score`, and returns `{ score, grade, dimensions, summary }`. The summary text also switches on `optimized`.

The agent tool `get_visibility` (`tools.ts:120`) calls `auditVisibility()` and persists the result to `getState().lastAudit`. This is the only place `lastAudit` is set, so the `AuditScorecard` only appears once the owner runs the audit. In the guided flow that is the last step, after enrich and restock, so the audit reads the already-enriched store and scores ~90, grade A-.

## `applyGeoOptimization` / `optimizeGeo` the write

`applyGeoOptimization(s)` (`geo.ts:255`) is the pure write. It does exactly three things:

1. For each product, set `p.enrichedDescription = ENRICHED_COPY[p.id]` (rich, entity-dense paragraphs) and `p.metafields = PRODUCT_METAFIELDS[p.id]` (structured facts).
2. Generate the three artifacts into `s.storefront.artifacts`: `genLlmsTxt`, `genSitemapXml`, `genRobotsTxt`.
3. Set `s.storefront.optimized = true`, which is the flag that injects JSON-LD on `/store`.

`ENRICHED_COPY` (`geo.ts:145`) is keyed by product id, e.g. the Yirgacheffe gets "A single-origin Ethiopia Yirgacheffe grown at 1,900-2,200m and washed-processed for clarity. ... notes of jasmine, bergamot, and Meyer lemon...". These are the same words the demo shows in the before to after copy diff.

`PRODUCT_METAFIELDS` (`geo.ts:164`) is also keyed by id and holds the structured attributes an LLM cites: `origin`, `region`, `altitude`, `process`, `roast_level`, `tasting_notes`, `recommended_brew`. The Yirgacheffe, for example, gets `Origin: Ethiopia`, `Region: Yirgacheffe`, `Altitude: 1,900-2,200m`, `Roast level: Light`, and so on.

The artifact generators write real content from state:

- `genLlmsTxt` (`geo.ts:214`) markdown: brand name, tagline, description, a `## Products` list with price, stock status, and the effective (enriched) description per product, and an `## About` block.
- `genSitemapXml` (`geo.ts:236`) a `urlset` covering `/`, `/store`, and `/store#<id>` for each product.
- `genRobotsTxt` (`geo.ts:245`) explicit `Allow: /` for eight AI agents (`GPTBot`, `ChatGPT-User`, `OAI-SearchBot`, `ClaudeBot`, `Claude-Web`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`), a wildcard `Allow: /`, and a `Sitemap:` line.

`optimizeGeo()` (`geo.ts:273`) is the tool wrapper, and it enriches only:

1. Force `s.storefront.built = true` (so GEO fixes work even if the owner jumps straight to optimize).
2. Call `applyGeoOptimization(s)`.
3. Return `{ productsEnriched, artifacts }`, where `productsEnriched` is the product count and `artifacts` lists the live routes (`/llms.txt`, `/sitemap.xml`, `/robots.txt`) plus `jsonLdInjected: true`.

It deliberately does NOT capture a before-audit, does NOT set `preOptimizeAudit`, and does NOT set `lastAudit`. The audit is a separate step (`get_visibility`). The agent tool `optimize_geo` (`tools.ts:127`) simply calls this.

## The artifact routes

Three Next route handlers serve the artifacts straight from state. All three are `runtime = "nodejs"` and `dynamic = "force-dynamic"` so they read live state on every request.

- `app/llms.txt/route.ts` returns `s.storefront.artifacts.llmsTxt` as `text/plain`, or a placeholder telling you to run "improve my AI visibility" if none has been generated.
- `app/sitemap.xml/route.ts` returns the sitemap as `application/xml`. **Pre-optimize it returns a 404 by design**, there genuinely is no sitemap yet, so the before/after is real and verifiable, not faked.
- `app/robots.txt/route.ts` pre-optimize returns a basic `User-agent: *` / `Allow: /` that says nothing about AI crawlers (so Discoverability honestly docks the `aiRobots` 4 points); post-optimize returns the generated AI-friendly file.

This is the verifiability the demo is built around: open `/sitemap.xml` before optimizing and you get a 404; open it after and you get a real XML document.

## JSON-LD on `/store`

`/store` is server-rendered from the same state (`app/store/page.tsx` -> `components/demo/Storefront.tsx`). When `storefront.optimized` is true, the page maps `storefrontJsonLd(state)` into `<script type="application/ld+json">` blocks in the markup (`Storefront.tsx:48`). Pre-optimize there is no JSON-LD on the page at all.

`storefrontJsonLd(s)` (`storefront.ts:75`) returns one `Organization` block plus one `Product` block per product. Each `Product` block carries `name`, the effective (enriched) `description`, a `brand`, and an `Offer` with `price`, `priceCurrency`, and `availability` (`https://schema.org/InStock` or `OutOfStock`). If a product has metafields, they ride into the schema as `additionalProperty` `PropertyValue` entries (`storefront.ts:61`), that's how an assistant cites "a washed Ethiopian grown at 1,900-2,200m with jasmine and bergamot notes." Optimizing also enriches the product copy and image alt text on the page. All of it is visible in view-source.

## What the audit scores in the enriched state

Because the rubric is real, the numbers are deterministic. With the seeded Wren Coffee Co. store, in the guided flow the audit runs last, after `optimize_geo` has enriched the store. At that point each dimension scores:

- Discoverability 20 (built + llms.txt + sitemap + AI-friendly robots)
- Quotability 24 (`round(7 * ~1.0)` 7, + JSON-LD 10 + metafields 7)
- Recommendability 18 (built 4 + optimized 11 + metafields 3)
- Transactability 19 (built 5 + optimized 11 + metafields 3)
- Reputation 9 (built 5 + optimized 4)

Composite **90, grade A-**.

There is no before to after delta in the scorecard anymore. `optimize_geo` no longer captures a before-state, so `preOptimizeAudit` is never set and `snapshot.previousScore` (`state.ts:42`) is always `undefined`. The scorecard renders only the final grade.

## How `AuditScorecard` renders it

`components/demo/AuditScorecard.tsx` is the visual scorecard, modeled on the real client audit decks. It takes a `StateSnapshot` whose `audit` is the latest `AuditResult` (the `lastAudit` set by `get_visibility`).

- **Empty state.** With no `audit`, it shows a dashed placeholder prompting "Are we showing up in AI search?" to run the audit.
- **Grade box.** A large letter grade and a count-up composite (`useCountUp`, ~900ms ease-out tween, `AuditScorecard.tsx:14`). The color shifts with the score via `toneFor` (`AuditScorecard.tsx:44`): maroon below 60, amber 60-79, green 80+. At 90 it reads green.
- **Delta chip.** The component still has code to render a `previousScore -> score` chip (`AuditScorecard.tsx:127`), but since nothing sets `previousScore`, `before` is always `null` and the chip never renders. Only the final grade shows.
- **Dimensions.** One `DimensionRow` per dimension: `earned/weight`, a progress bar colored by percent (`barColor`), the "what it measures" line, and the `finding`.
- **Competitive set.** An illustrative table of fictional roasters (Drift Coffee 79, Cardinal Roasters 84, Harbor & Vine 81, `AuditScorecard.tsx:57`) plus "you," sorted by score, with a category average of 81. The footnote labels these as fictional so no real company is misrepresented. At 90 the store leads the set, and the footnote reads "leads its category set."

## Related: `structuredContext`

`structuredContext(s)` (`geo.ts:289`) feeds the AI-preview panel (`app/api/ai-preview/route.ts`). Optimized, it returns the stored `llms.txt` plus the `storefrontJsonLd` as pretty JSON, the structured layer an assistant would actually read. Pre-optimize it returns only the thin, unstructured one-liners, so the preview makes the gap concrete.

## A note on the demo's simulation

The audit and the writes are real, but two things are simulated for the demo:

- **Artificial tool latency.** `runTool` sleeps before dispatch using a `LATENCY` map (`tools.ts:79`): `get_visibility` 1100ms, `optimize_geo` 2400ms, `build_storefront` 1500ms. This is purely for pacing the demo; it does no work.
- **State is in-memory.** The store lives in a single module pinned to `globalThis` (`state.ts`); there's no database. A server restart (or the Reset button via `resetState`) returns to the seed.

Real-world AI visibility is not simulated and not claimed to be instant. Making the store AI-legible is not the same as instant visibility; the engine writes a machine-readable layer that crawlers index over time. The score moves because the artifacts are genuinely there; the downstream visibility follows on the crawlers' schedule.
