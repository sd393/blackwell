# Getting Started

Install, run, and configure the Blackwell repo — a Next.js 16 marketing site plus an interactive investor demo of an AI store manager.

## Prerequisites

- **Node.js** — Next.js 16 (`next@16.2.6`) and React 19 are the floor; use Node 20+ at minimum (Node 22 is known-good).
- **pnpm** — the install/run instructions are written for pnpm. There is no `packageManager` or `engines` field in `package.json`, so nothing enforces this.

## Install

```bash
pnpm install
```

## Scripts

All scripts live in `package.json`:

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs `next dev` — local dev server with hot reload at `http://localhost:3000`. |
| `pnpm build` | Runs `next build` — production build. See the type-checking note below. |
| `pnpm start` | Runs `next start` — serves the build from `pnpm build`. Run `pnpm build` first. |
| `pnpm lint` | Runs `eslint .` — lints the whole repo. |

### Linting

ESLint config is `eslint.config.mjs` (flat config). It extends `eslint-config-next` core-web-vitals + TypeScript presets. Two things to know:

- `components/ui/**` is ignored — those are shadcn/ui generated primitives.
- Several React Compiler rules (`react-hooks/set-state-in-effect`, `static-components`, `immutability`) are downgraded from errors to **warnings** on purpose. They fire on idiomatic patterns in the demo (mount-time data fetch, small inline presentational helpers), so they are kept as signal rather than a gate. See `eslint.config.mjs:15-25`.

## Type-checking note

`next.config.mjs:3-5` sets `typescript.ignoreBuildErrors: true`. That means **`pnpm build` will not fail on TypeScript errors** — the build emits regardless. This is convenient for the demo but means the build is not a real type check.

To actually type-check, run the compiler directly:

```bash
pnpm exec tsc --noEmit
```

`tsconfig.json` already has `strict: true` and `noEmit: true`, so this surfaces type errors without producing output.

## Environment

Copy the example file and (optionally) add a key:

```bash
cp .env.local.example .env.local
```

`.env.local.example` defines two variables:

- **`OPENAI_API_KEY`** — **optional.** The demo's guided flow (build → enrich → restock → audit, plus photo intake) is fully deterministic, so the full demo runs end to end **with no key at all**. A key only powers two things: off-script chat (messages the deterministic router doesn't recognize get handed to the live OpenAI loop) and the AI-representation preview. Without a key, an off-script message gets a short "here's what I can do" reply instead. See `runAgent` in `components/demo/lib/agent.ts`.
- **`BLACKWELL_MODEL`** — **optional.** Defaults to `gpt-4o`. Consumed at `components/demo/lib/agent.ts:7` and `app/api/ai-preview/route.ts` as `process.env.BLACKWELL_MODEL ?? "gpt-4o"`.

You can run the entire project without an `.env.local` at all — the demo is built to work key-free because the guided flow is deterministic.

## Run it

```bash
pnpm dev
```

Then open:

- **`/`** — the marketing landing page.
- **`/demo`** — the interactive investor demo: a 3-tab dashboard (SMS, Storefront, Dashboard) where the owner talks to one agent that operates the store by calling tools. Attach product photos or just say "set up my store" to start. Use **Reset** to restore the starting state between runs (it re-seeds the in-memory state without a server restart).
- **`/store`** — the storefront the agent generates. View-source here to see the JSON-LD; `/llms.txt`, `/sitemap.xml`, and `/robots.txt` are also live routes.

## Import alias

`tsconfig.json:25-29` maps `@/*` to the repo root:

```ts
import { runAgent } from "@/components/demo/lib/agent"
```

`@/` resolves from the project root, not from `src/` (there is no `src/`).

## Project layout

```
app/                  Next.js App Router
  page.tsx              landing page (/)
  demo/page.tsx         interactive demo (/demo)
  store/page.tsx        generated storefront (/store)
  api/                  route handlers: agent, ai-preview, reset, state
  llms.txt/             generated AI-facing files served as routes
  sitemap.xml/          (each is a route.ts under app/)
  robots.txt/
  layout.tsx globals.css
components/             landing-page sections (hero, features, footer, ...)
  demo/                 the demo: Dashboard, ChatPanel, SmsPanel, PhotoPicker,
                        StorePreview, StorefrontCard, AuditScorecard,
                        InventoryCard, Storefront, ...
    lib/                agent.ts tools.ts state.ts seed.ts geo.ts
                        geoDimensions.ts storefront.ts types.ts
  ui/                   shadcn/ui generated primitives (lint-ignored)
public/coffee/          product images for the seeded Wren Coffee Co. store
```

`components/demo/AnalyticsDashboard.tsx` and `components/demo/VisibilityCard.tsx` still exist but are legacy and currently unused.

The demo's source of truth is a single in-memory module (`components/demo/lib/state.ts`, seeded from `seed.ts`). There is no database, no auth, and a single tenant.
