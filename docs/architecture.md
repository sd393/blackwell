# Architecture

How the Blackwell marketing site and its interactive investor demo fit together: a Next.js app where one in-memory store backs both the AI agent and the dashboard that renders it.

## Stack

- **Next.js 16** (`16.2.6`), App Router.
- **React 19** — a mix of React Server Components (the static marketing pages and route handlers) and `"use client"` components for the interactive demo.
- **Tailwind CSS v4** (`@tailwindcss/postcss`), with colors written inline as hex literals throughout the demo components.
- **OpenAI SDK** (`openai` v6) for the agent's off-script chat loop. The model defaults to `gpt-4o` and is overridable with `BLACKWELL_MODEL`.

There is no database, no auth, and no Shopify integration. The repo was refactored; any Shopify code is gone. The product types still carry Shopify vocabulary ("metafield") because that's the data model GEO optimization mimics, not because anything talks to Shopify.

## The centerpiece: one in-memory global store

Everything in the demo reads and writes a single `StoreState` object that lives in module memory and is pinned to `globalThis`. This is the whole architecture in one file: `components/demo/lib/state.ts`.

```ts
// components/demo/lib/state.ts:8
const STORE_KEY = "__blackwell_store__" as const
const g = globalThis as GlobalWithStore

export function getState(): StoreState {
  if (!g[STORE_KEY]) {
    g[STORE_KEY] = makeSeed()
  }
  return g[STORE_KEY]!
}
```

### Why pin it to `globalThis`

A plain module-level `let` would not survive two things that Next does routinely:

1. **Dev hot-reload.** When you edit a file, Next re-evaluates affected modules. A module-scoped variable would be re-initialized back to the seed on every save, wiping any state the agent built up. Pinning to `globalThis` keeps the object alive across module re-evaluation.
2. **Multiple module instances in one process.** Different route handlers and RSC renders can end up with their own copy of a module. By stashing the store on the single shared `globalThis`, every caller — `/api/agent`, `/api/state`, `/api/reset`, and the `/store`, `/llms.txt`, `/sitemap.xml`, `/robots.txt` route handlers — reads and mutates the same object.

The comment in the file states this directly (`state.ts:4`): it survives hot-reload and is shared across every route handler / RSC render in the same Node process.

### What this means in practice

- **Single source of truth.** The agent's tools mutate `getState()`; the dashboard reads a snapshot of `getState()`. There is no second copy to keep in sync.
- **Single tenant.** The store is seeded once with Wren Coffee Co. (`components/demo/lib/seed.ts`) — one brand, six coffee products. There is no notion of multiple users or stores.
- **Per-process, not persistent.** State lives only as long as the Node process. Restart the server and it re-seeds. There is no disk or DB write anywhere.
- **Reset without restart.** The Reset button hits `/api/reset`, which calls `resetState()` (`state.ts:24`) to overwrite the global with a fresh `makeSeed()`. That's how the demo returns to a clean slate between runs.

A consequence worth naming: because the store is process-global and shared, the demo is effectively single-session. Two browser tabs (or two viewers) hit the same backing object and will see each other's changes. That's fine for a one-operator investor demo and is the explicit design.

## State shape

The full server-side state is `StoreState` in `components/demo/lib/types.ts`:

```ts
interface StoreState {
  brand: Brand
  products: Product[]
  storefront: StorefrontState   // built, optimized, pendingSetup, plus written artifacts
  lastAudit?: AuditResult       // most recent visibility audit (before/after)
  preOptimizeAudit?: AuditResult
}
```

- `Product` carries the seed `description` (a deliberately thin one-liner) plus two fields that stay empty until `optimize_geo` runs: `enrichedDescription` and `metafields` (structured facts like origin, roast level, process, tasting notes).
- `StorefrontState` holds two booleans (`built`, `optimized`), an optional `pendingSetup` flag, and an `artifacts` bag — the real `llmsTxt`, `sitemapXml`, and `robotsTxt` strings that the optimize step writes and the public routes serve.
- `AuditResult` is a 0-100 `score`, a letter `grade`, a `summary`, and a per-`dimensions` breakdown. The five dimensions (Discoverability, Quotability, Recommendability, Transactability, Reputation) and their weights live in `components/demo/lib/geoDimensions.ts`; the scoring engine in `geo.ts` computes each dimension's `earned` from actual state.

### The `pendingSetup` flag

`pendingSetup` (on `StorefrontState`, `types.ts:46`) bridges the photo-attach setup flow. When the owner attaches product photos and has no store yet, `runAgent` sets `pendingSetup = true`, "reads" the photos into draft listings, and asks the owner to confirm. On the owner's next affirmative message, `runAgent` clears the flag, calls `build_storefront`, and the store goes live. It is purely a one-turn handshake; nothing persists past the confirm.

### What the client gets

The client never receives raw `StoreState`. `snapshot()` (`state.ts:30`) projects it into a serializable `StateSnapshot`:

```ts
interface StateSnapshot {
  brand: Brand
  products: Product[]
  storefront: { built: boolean; optimized: boolean; url: string; storeHref: string }
  audit?: AuditResult
  previousScore?: number   // pulled from preOptimizeAudit for the before/after
}
```

The snapshot flattens `storefront` (and drops the server-only `pendingSetup`) and adds two display-oriented fields: `url` (cosmetic, `wrencoffee.com`) and `storeHref` (`/store`, the real local route the dashboard opens). `previousScore` is lifted out of `preOptimizeAudit` so the scorecard can show the jump.

## Data flow

The client `Dashboard` (`components/demo/Dashboard.tsx`) is the only stateful page. It holds the chat thread and the latest `StateSnapshot` in React state, and talks to three JSON routes.

```
                         ┌──────────────────────────────────────────────┐
                         │  globalThis.__blackwell_store__ : StoreState  │
                         │  (single in-memory source of truth)           │
                         └──────────────────────────────────────────────┘
                            ▲ mutate          ▲ read           ▲ overwrite
                            │                 │                │
        ┌───────────────────┴──────┐  ┌───────┴───────┐  ┌─────┴──────────┐
        │  runAgent → tools        │  │  snapshot()   │  │  resetState()  │
        │  build_storefront        │  └───────┬───────┘  └─────┬──────────┘
        │  get_visibility          │          │                │
        │  optimize_geo            │          │                │
        │  update_inventory        │          │                │
        │  check_inventory         │          │                │
        └───────────▲──────────────┘          │                │
                    │ POST /api/agent   GET /api/state   POST /api/reset
                    │ {text,snapshot,fallback}  {snapshot}      {snapshot}
                    │                          │                │
        ┌───────────┴──────────────────────────┴────────────────┴─────────┐
        │  Dashboard.tsx (client)  ──  chat thread + StateSnapshot in state │
        │  SMS tab · Storefront tab · Dashboard tab (cards re-render)       │
        └──────────────────────────────────────────────────────────────────┘
```

### On mount

`Dashboard` calls `loadState()` → `GET /api/state` (`app/api/state/route.ts`), which returns `{ snapshot: snapshot() }`. The cards render the current store.

### On a chat message

1. The user sends text (and optionally attaches photos) in the SMS or Dashboard tab. `Dashboard.send()` POSTs `{ messages, images }` to `/api/agent`, where `messages` is the full chat history and `images` is the count of attached photos.
2. `app/api/agent/route.ts` calls `runAgent(messages, { images })` (`components/demo/lib/agent.ts`).
3. `runAgent` returns `{ text, snapshot, fallback }`. The agent's tools (`components/demo/lib/tools.ts`) mutate the global store as they run; then `snapshot()` reads the now-updated state for the response.
4. The client appends `text` to the chat thread and, if a `snapshot` came back, replaces its snapshot state — which re-renders every card (stats, scorecard, storefront, inventory, catalog).

### On reset

`POST /api/reset` (`app/api/reset/route.ts`) calls `resetState()` then returns a fresh snapshot. The client clears the chat back to the welcome message and swaps in the re-seeded snapshot.

## The agent: deterministic guided flow, live model for off-script

`runAgent` (`agent.ts:241`) runs the demo's core flow deterministically and only reaches for the live model when the message is genuinely off-script. The response's `fallback` boolean tells you which path handled the turn:

- **Photo intake (deterministic).** If photos are attached and no store exists yet, `runAgent` sets `storefront.pendingSetup`, lists draft listings from the catalog, and asks for a confirm. The owner's next affirmative reply clears the flag and calls `build_storefront`. `fallback: true`.
- **Guided router (deterministic).** `routeGuided` (`agent.ts:131`) maps plain English to the right tool for the whole build → enrich → restock → audit flow, using keyword regex on the last user message. A bare "yes" runs whatever the agent just offered (the current `nextStep`). It writes the confirmation text itself, including the nudge toward the next step. `fallback: true`.
- **Live model (off-script).** Only when the message matches none of the guided patterns does `runAgent` hand the history to `runWithOpenAI` (a real tool-use loop, up to `MAX_TURNS = 6`, with the OpenAI function schemas in `TOOLS`). This path runs only if `OPENAI_API_KEY` is set. `fallback: false`.
- **No-key off-script.** With no key and an unrecognized message (or if the live call throws), `runAgent` returns a short "here's what I can do" reply. `fallback: true`.

In short: `fallback: true` means the deterministic router (or photo intake) handled the turn with no live model call; `fallback: false` means the live OpenAI loop produced the reply. The guided flow being deterministic is why the demo runs identically with or without a key.

The honest framing, from the code's own comments (`agent.ts:85`): only the natural-language *routing* is deterministic. The tools it calls are the same ones the model would call, and the score and files they produce are real.

### What's mocked vs. real

- **Artificial tool latency is mocked.** `runTool` sleeps before each tool (`tools.ts`): `build_storefront` 1500ms, `get_visibility` 1100ms, `optimize_geo` 2400ms, `update_inventory` 600ms, `check_inventory` 450ms. This is staging so each action reads as work happening rather than an instant flip.
- **Photo classification is deterministic.** When the owner attaches photos, the "reading" of them is mapped to the seed catalog rather than run through a vision model, so the rest of the demo stays coherent. The intake comment in `agent.ts` notes you could swap in a real vision call against the attached images.
- **The audit score is computed, not faked.** `auditVisibility()` in `geo.ts` scores each GEO dimension from actual state (whether a sitemap exists, whether products carry metafields, etc.), so the before/after is a real function of what the agent did.
- **The published artifacts are real and served on real routes.** `optimize_geo` writes `llmsTxt`, `sitemapXml`, and `robotsTxt` into state, and the route handlers at `/llms.txt`, `/sitemap.xml`, `/robots.txt` serve exactly those strings. Before optimize, `/sitemap.xml` genuinely returns a 404 so the before/after is verifiable, not theater.
- **The storefront is rendered for real.** `build_storefront` only flips `storefront.built = true`; the actual HTML is produced at `/store` by reading the same state, with JSON-LD injected only after optimize has run (`components/demo/lib/storefront.ts`).

## Why state-touching routes are `nodejs` + `force-dynamic`

Every route that reads or writes the store declares:

```ts
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
```

This appears in `app/api/agent/route.ts`, `app/api/state/route.ts`, `app/api/reset/route.ts`, and the artifact routes (`/llms.txt`, `/sitemap.xml`).

- **`runtime = "nodejs"`** keeps these handlers on the Node runtime rather than the Edge runtime. The whole design depends on a single long-lived Node process holding `globalThis.__blackwell_store__`. The Edge runtime gives no such shared, mutable, persistent process memory, and the agent path uses the OpenAI Node SDK.
- **`dynamic = "force-dynamic"`** opts the route out of any static caching or prerendering. These responses depend on mutable in-memory state, so a cached or build-time-rendered response would be wrong — it would show a stale store, or the seed snapshot frozen at build time. Forcing dynamic guarantees each request reads the live state.

## File map

| Concern | File |
| --- | --- |
| Global store + snapshot + reset | `components/demo/lib/state.ts` |
| State and snapshot types | `components/demo/lib/types.ts` |
| Single-tenant seed (Wren Coffee Co.) | `components/demo/lib/seed.ts` |
| Guided router + photo intake + live model loop | `components/demo/lib/agent.ts` |
| Tool dispatch + artificial latency | `components/demo/lib/tools.ts` |
| GEO audit scoring | `components/demo/lib/geo.ts`, `components/demo/lib/geoDimensions.ts` |
| Storefront flip + JSON-LD builders | `components/demo/lib/storefront.ts` |
| Chat → agent route | `app/api/agent/route.ts` |
| Snapshot read route | `app/api/state/route.ts` |
| Reset route | `app/api/reset/route.ts` |
| AI-representation preview route | `app/api/ai-preview/route.ts` |
| Demo UI (3 tabs: SMS / Storefront / Dashboard) | `components/demo/Dashboard.tsx` |
| Chat surfaces + photo attach | `components/demo/ChatPanel.tsx`, `components/demo/SmsPanel.tsx`, `components/demo/PhotoPicker.tsx` |
| Audit scorecard card | `components/demo/AuditScorecard.tsx` |
| Storefront preview + status card | `components/demo/StorePreview.tsx`, `components/demo/StorefrontCard.tsx` |
| Demo page | `app/demo/page.tsx` |
| Public artifacts served from state | `app/llms.txt/`, `app/sitemap.xml/`, `app/robots.txt/`, `app/store/` |

`components/demo/AnalyticsDashboard.tsx` and `components/demo/VisibilityCard.tsx` still exist but are legacy and currently unused (nothing imports them). The earlier static-demo scaffolding (`StaticDemo.tsx`, `Reveal.tsx`, `lib/demoData.ts`) has been removed.
