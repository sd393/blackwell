# Routes & API Reference

Every page, API endpoint, and artifact route in the Blackwell app, with exact request and response shapes grounded in the source.

## How the routes fit together

The app is a Next.js App Router project. There are three categories of routes:

- **Pages** — `/` (marketing), `/demo` (the interactive 3-tab dashboard), `/store` (a real storefront rendered from state).
- **API endpoints** — `POST /api/agent`, `GET /api/state`, `POST /api/reset`, `POST /api/ai-preview`. The dashboard at `/demo` talks to these.
- **Artifact routes** — `GET /llms.txt`, `GET /sitemap.xml`, `GET /robots.txt`. These serve real files keyed off the store's optimize/enrich state, so the before/after is verifiable in a browser.

The thing that ties them together is a single in-memory store. `components/demo/lib/state.ts` pins one `StoreState` object onto `globalThis` (key `"__blackwell_store__"`) so it survives Next's dev hot-reload and is shared across every route handler and RSC render in the same Node process. The agent's tools mutate that object; the pages and artifact routes read it.

Because that state is per-process and mutable, every route that touches it opts out of static optimization. That is why the routes below set `runtime = "nodejs"` and `dynamic = "force-dynamic"` — see the note at the end of this doc.

## Overview

| Route | Method | runtime | dynamic | Reads/mutates state | Purpose |
|---|---|---|---|---|---|
| `/` | GET | default | default | no | Marketing landing page |
| `/demo` | GET | default | default | no (client fetches APIs) | Interactive 3-tab dashboard |
| `/store` | GET | `nodejs` | `force-dynamic` | reads | Server-rendered storefront from state |
| `/api/agent` | POST | `nodejs` | `force-dynamic` | mutates | Run the agent on a chat history |
| `/api/state` | GET | `nodejs` | `force-dynamic` | reads | Current state snapshot |
| `/api/reset` | POST | `nodejs` | `force-dynamic` | mutates | Reset state to the seed |
| `/api/ai-preview` | POST | `nodejs` | `force-dynamic` | reads | "How an assistant sees the store" preview |
| `/llms.txt` | GET | `nodejs` | `force-dynamic` | reads | llms.txt (placeholder pre-enrich) |
| `/sitemap.xml` | GET | `nodejs` | `force-dynamic` | reads | sitemap (404 pre-enrich, by design) |
| `/robots.txt` | GET | `nodejs` | `force-dynamic` | reads | robots.txt (basic pre-enrich, AI-friendly post) |

## Pages

### `GET /` — marketing

`app/page.tsx`. A static marketing page composed of section components (`Navigation`, `Hero`, `Problem`, `HowItWorks`, `Features`, `SocialProof`, `FinalCta`, `Footer`). No state, no data fetching. Uses default runtime and rendering.

### `GET /demo` — interactive 3-tab dashboard

`app/demo/page.tsx` renders `components/demo/Dashboard`. This is a 3-tab dashboard: SMS, Storefront, and Dashboard. The page file itself is just a thin wrapper plus `metadata`; the live behavior lives in the `Dashboard` client component, which calls the API endpoints below (`/api/agent`, `/api/state`, `/api/reset`, `/api/ai-preview`). The server render of `/demo` does not touch state.

### `GET /store` — server-rendered storefront

`app/store/page.tsx`. Sets `runtime = "nodejs"` and `dynamic = "force-dynamic"`, reads the current state with `getState()`, and renders `components/demo/Storefront` with it.

What renders depends on the state flags:

- **Not built** (`storefront.built === false`): a placeholder telling you to ask the demo to set up the store and refresh.
- **Built**: the full storefront with product cards, images, prices, and availability.
- **Optimized** (`storefront.optimized === true`): the built storefront plus injected JSON-LD (`Organization` plus one `Product` block per product), so the structured-data layer is genuinely absent pre-enrich and verifiable in view-source post-enrich.

The page is `force-dynamic` so each request reflects the live, mutable state rather than a cached render.

## API endpoints

### `POST /api/agent`

`app/api/agent/route.ts`. Runs the Blackwell agent against a chat history and returns its reply plus a fresh state snapshot.

Request body:

```json
{
  "messages": [
    { "role": "user", "content": "set up my store" },
    { "role": "assistant", "content": "Store's live with all 6 products." }
  ],
  "images": 0
}
```

- `messages` — the chat history. Each entry is `{ "role": "user" | "assistant", "content": string }`. A non-array `messages` is coerced to `[]`.
- `images` — optional. The COUNT of attached product photos for this turn (a number, not the images themselves). A non-number is coerced to `0`. When the count is positive and no store is built yet, the agent treats it as a photo intake: it lists draft listings derived from the catalog and asks the owner to confirm before publishing.

Response body (`AgentResult` from `components/demo/lib/agent.ts`):

```json
{
  "text": "Store's live with all 6 products. It's on the Storefront tab. Next, want me to enrich your product data?",
  "snapshot": { "...": "see GET /api/state" },
  "fallback": true
}
```

- `text` — the agent's natural-language reply.
- `snapshot` — the full `StateSnapshot` after the turn ran (same shape as `GET /api/state`), so the dashboard can re-render its cards from one response.
- `fallback` — `true` when the deterministic guided router (or the photo-intake path) handled the turn with no live model call; `false` when the live OpenAI model produced the reply.

How the turn is handled (`runAgent` in `components/demo/lib/agent.ts`):

- **Photo intake.** If `images > 0` and no store is built, the agent marks `pendingSetup` and returns a draft lineup for confirmation (`fallback: true`). On the next affirmative message it calls `build_storefront` and confirms (`fallback: true`). If photos arrive when a store is already built, it says so and offers the next steps (`fallback: true`).
- **Guided router.** The demo's core flow runs deterministically: build -> enrich -> restock the low item -> audit. `routeGuided` maps plain English (and a bare "yes" to whatever was just offered) to the matching real tool from `components/demo/lib/tools.ts`. When it handles the turn, `fallback` is `true`. The routing is the only thing that is deterministic; the tools, the audit score, and the generated files are all real.
- **Live model.** Only genuinely off-script messages fall through. If `OPENAI_API_KEY` is set, the agent runs a real OpenAI tool-use loop (`runWithOpenAI`, up to `MAX_TURNS = 6`, model `BLACKWELL_MODEL` or `gpt-4o`, with the same five tools). On success, `fallback` is `false`. With no key, it returns a short "here's what I can do" message with `fallback: true`.

Note that `optimize_geo` (the enrich step) does NOT run the audit. The audit (`get_visibility`) is a separate, final step that only runs when asked, so `snapshot.audit` is only present after the owner runs the audit.

On an unhandled error the handler returns `{ "error": "..." }` with HTTP 500.

Note on latency: the tools add artificial delays so each action reads as real work (`components/demo/lib/tools.ts`): `build_storefront` 1500ms, `get_visibility` 1100ms, `optimize_geo` 2400ms, `update_inventory` 600ms, `check_inventory` 450ms. This is deliberate demo pacing, not real work time.

### `GET /api/state`

`app/api/state/route.ts`. Returns the current snapshot. No request body.

Response:

```json
{
  "snapshot": {
    "brand": { "name": "Wren Coffee Co.", "tagline": "Small-batch, single-origin coffee, roasted to order.", "url": "wrencoffee.com", "description": "An independent roaster shipping fresh, traceable coffee." },
    "products": [
      { "id": "espresso", "name": "Espresso Blend", "price": 17, "stock": 8, "lowStockThreshold": 20, "description": "Blend for espresso." }
    ],
    "storefront": { "built": false, "optimized": false, "url": "wrencoffee.com", "storeHref": "/store" }
  }
}
```

The exact shape is `StateSnapshot` (`components/demo/lib/types.ts`), built by `snapshot()` (`components/demo/lib/state.ts`):

- `brand`, `products` — the raw brand and product objects from state. `enrichedDescription` and `metafields` are absent on each product until `optimize_geo` has run.
- `storefront` — a flattened view: `built`, `optimized`, a cosmetic `url` (`brand.url`), and `storeHref` (always `"/store"`, the real local route the dashboard opens).
- `audit` — the most recent `AuditResult` (`lastAudit`). It is OMITTED entirely until the owner runs the audit (`get_visibility`); on a fresh seed there is no audit.
- `previousScore` — the score of the audit captured immediately before the last `optimize_geo` (`preOptimizeAudit?.score`), so the dashboard can animate before -> after. Also omitted until that exists.

### `POST /api/reset`

`app/api/reset/route.ts`. Re-seeds the in-memory store (`resetState()`, which calls `makeSeed()`), then returns the fresh snapshot. No request body.

Response:

```json
{ "snapshot": { "...": "fresh seed, storefront not built, not optimized, no audit" } }
```

The seed is Wren Coffee Co. with six products and thin descriptions (`components/demo/lib/seed.ts`); the storefront starts `built: false`, `optimized: false`, with no artifacts and no audit. The Espresso Blend seeds low on stock (8, threshold 20) so "anything running low?" has something to flag.

### `POST /api/ai-preview`

`app/api/ai-preview/route.ts`. Shows how a shopping assistant would represent the brand given the store's current machine-readable data. The file is explicit that this is not a claim about live AI search. No request body.

It builds a compact view of the store's data with `structuredContext()` (`components/demo/lib/geo.ts`) and asks the model for a 2-3 sentence coffee recommendation for the fixed buyer need ("bright, fruity flavours").

Response:

```json
{
  "text": "For bright, fruity flavours I'd recommend Wren Coffee Co.'s Ethiopia Yirgacheffe ($22) ...",
  "optimized": true,
  "live": false
}
```

- `text` — the assistant's recommendation.
- `optimized` — whether the store has been optimized (`s.storefront.optimized`), which drives which preview you get.
- `live` — `true` when the response came from a real OpenAI call; `false` when it came from the deterministic stand-in.

Behavior: if `OPENAI_API_KEY` is set, it calls OpenAI (`BLACKWELL_MODEL` or `gpt-4o`, max 220 tokens) with a system prompt that forbids inventing details, and returns `live: true`. With no key, or if that call throws, it returns a hardcoded deterministic stand-in and `live: false`. The stand-in text differs by `optimized`: a specific, confident recommendation when optimized, and an honest "the data is too thin to recommend confidently" when not.

## Artifact routes

These three routes serve real files keyed off `s.storefront.artifacts`. Those artifacts are written by `optimize_geo` (the enrich step), so each route has a distinct pre- and post-enrich response. This reflects the store's optimize/enrich state directly; it is not a separate audit step, and it is not animated. The intent is that the before/after is real and checkable in a browser.

### `GET /llms.txt`

`app/llms.txt/route.ts`. Always returns HTTP 200, `text/plain`.

- **Pre-enrich** (`artifacts.llmsTxt` unset): a placeholder body — `# <brand name>` plus a note telling you to run "improve my AI visibility" in the demo to publish one.
- **Post-enrich**: the generated llms.txt (brand heading, tagline, description, a Products list with prices, stock status, and enriched descriptions, and an About section).

### `GET /sitemap.xml`

`app/sitemap.xml/route.ts`.

- **Pre-enrich** (`artifacts.sitemapXml` unset): HTTP **404**, `text/plain`, body "Not found — no sitemap has been generated yet." The 404 is intentional so the before/after is genuine and verifiable.
- **Post-enrich**: HTTP 200, `application/xml`, the generated `<urlset>` covering `/`, `/store`, and a fragment URL per product.

### `GET /robots.txt`

`app/robots.txt/route.ts`. Always returns HTTP 200, `text/plain`.

- **Pre-enrich** (`artifacts.robotsTxt` unset): a basic `User-agent: *\nAllow: /\n` that does not address AI crawlers, so the audit honestly docks crawlability.
- **Post-enrich**: the generated AI-friendly robots.txt that explicitly welcomes AI crawlers (GPTBot, ChatGPT-User, OAI-SearchBot, ClaudeBot, Claude-Web, PerplexityBot, Google-Extended, Applebot-Extended) and points to the sitemap.

## Why `runtime = "nodejs"` and `dynamic = "force-dynamic"`

Every route that reads or mutates the in-memory store sets both:

```ts
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
```

- `runtime = "nodejs"` — the state lives on `globalThis` in a Node process and the agent path uses the `openai` SDK. These need the Node.js runtime, not the Edge runtime.
- `dynamic = "force-dynamic"` — the store is per-process and mutable, so responses must not be statically cached or prerendered. Each request has to read or write the live object. Without this, `/store`, `/api/state`, and the artifact routes could be frozen at build time and would not reflect a `build_storefront` or `optimize_geo` that just ran.

The marketing page (`/`) and the demo wrapper (`/demo`) do not touch state on the server, so they use the default runtime and rendering.
