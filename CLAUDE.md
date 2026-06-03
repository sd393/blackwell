# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

One Next.js 16 app (App Router, React 19, Tailwind v4) that serves **three things at once**:

1. **Marketing site** for Blackwell — a GEO / "AI store manager" startup (`/`, composed in `app/page.tsx` from `components/*.tsx`).
2. **The Blackwell investor demo** (`/demo` dashboard, `/store` generated storefront) — an AI agent that operates a DTC store by calling tools.
3. **A Shopify Sidekick contrast** (`/shopify`) — a replica of Shopify's admin + its advice-only copilot, used for a live side-by-side: Blackwell *does* the GEO work; Sidekick only *tells you how*.

The pitch and competitive framing live in `blackwell_summary_doc.txt`; the demo's user-facing contract lives in `README.md`. Read both before changing demo behavior.

## Commands

```bash
pnpm install        # uses pnpm-lock.yaml
pnpm dev            # next dev — http://localhost:3000 (/, /demo, /store, /shopify)
pnpm build          # next build
pnpm start          # serve the production build
pnpm lint           # eslint . — flat config in eslint.config.mjs (next/core-web-vitals + next/typescript)
```

There is **no test framework** in this repo — no test runner, no `*.test.ts`, no single-test command.

`next.config.mjs` sets `typescript.ignoreBuildErrors: true`, so `pnpm build` will **not** fail on type errors. Run `pnpm exec tsc --noEmit` if you need real type checking. Images are `unoptimized`.

### Environment

The agent uses **OpenAI** (not Anthropic — see the note in `components/demo/lib/tools.ts`). Copy `.env.local.example` → `.env.local` and set `OPENAI_API_KEY`. `BLACKWELL_MODEL` defaults to `gpt-4o`. **The demo fully works with no key** via a deterministic fallback (see below).

## Architecture — the demo (read this before touching `/demo`, `/store`, or `/shopify`)

### Single in-memory state is the source of truth
`components/demo/lib/state.ts` holds the entire store as one mutable object **pinned to `globalThis`** (`__blackwell_store__`). This is deliberate: it survives Next's dev hot-reload and is shared across every route handler and RSC render in the same Node process. There is **no database, no auth, single tenant** — the one tenant (Wren Coffee Co.) is defined in `seed.ts`. `resetState()` re-seeds without a server restart (the "Reset" button → `POST /api/reset`).

Because state is per-process and mutable, every route that reads or mutates it sets `export const runtime = "nodejs"` and `export const dynamic = "force-dynamic"` — keep that on any new state-touching route.

### The agent loop has two paths that run the *same real tools*
`components/demo/lib/agent.ts`:
- **`runWithOpenAI`** — a real OpenAI function-calling loop (max 6 turns) over the 5 tools in `tools.ts`.
- **`runFallback`** — a keyword/regex intent router that fires the same tools when there's no API key or the API call throws.

**Invariant to preserve:** only the natural-language *routing* is ever mocked. The visibility score and every generated artifact stay 100% real on both paths. The fallback also enforces the one-step-at-a-time script (build ≠ audit ≠ optimize are distinct turns) that the system prompt describes — if you change tool behavior, keep both paths in sync.

### The GEO engine is a real audit, not an animation
`components/demo/lib/geo.ts` is the heart of the demo:
- `auditVisibility()` computes a 0–100 score as a **rubric over actual state** across 6 dimensions (presence of artifacts, entity-richness of copy via `richness()`, whether `robots.txt` names AI crawlers, etc.).
- `optimizeGeo()` writes **real artifacts into state** — `llms.txt`, `sitemap.xml`, `robots.txt`, enriched per-product copy (`ENRICHED_COPY`), structured metafields (`PRODUCT_METAFIELDS`) — then flips `storefront.optimized`, then **re-audits**. The score rises (~27 → ~88) for genuine, verifiable reasons.

Those artifacts are served on real routes: `app/llms.txt/route.ts`, `app/sitemap.xml/route.ts`, `app/robots.txt/route.ts`, all reading from state. JSON-LD (`storefront.ts` → `storefrontJsonLd`) is injected into `/store` only after optimize. **You can verify the demo by view-source / curling these routes before and after.** Don't replace this with hardcoded numbers.

**Honesty principle (do not violate):** making a store AI-legible ≠ making it instantly appear in ChatGPT/Perplexity. The system prompt, UI copy, and `ai-preview` route all say so. Keep new copy honest.

### The Shopify contrast is wired to the *same* dimensions
`components/demo/lib/geoDimensions.ts` (`GEO_DIMENSIONS`) is a shared single source of truth. Blackwell's audit engine and Shopify's Sidekick (`components/shopify/lib/sidekick.ts`) both reference it, so the two sides line up 1:1 by construction. Sidekick is **advice-only by design**: its API route (`app/api/shopify-sidekick/route.ts`) exposes **no state-mutating tools**, its GEO-audit reply is a deterministic canned response, and "draft descriptions" reuses Blackwell's `ENRICHED_COPY`/`PRODUCT_METAFIELDS` but only emits them as text to paste. Preserve that asymmetry — it *is* the demo's argument.

### Client ⇄ server flow
`components/demo/Dashboard.tsx` (client) drives everything: it loads state from `GET /api/state`, POSTs chat to `/api/agent` (which returns `{ text, snapshot, fallback }` so the cards re-render from the fresh snapshot), and resets via `POST /api/reset`. The dashboard has four views: `chat`, `sms`, `storefront`, `analytics`. `PlatformSwitcher` toggles between `/demo` and `/shopify` for live presentation.

## Layout & conventions

- **Path alias:** `@/*` → repo root (`tsconfig.json`). e.g. `@/components/demo/lib/state`.
- **Two visual worlds:** marketing + Blackwell demo use the **Geist** font and a warm cream palette (`#FAF9F6`, `#1B1A17`, …); the `/shopify` route scopes **Inter** to feel like Shopify. Keep them distinct.
- `components/ui/*` is **shadcn/ui** (new-york style, `components.json`) — generated primitives; prefer composing them over hand-rolling.
- This repo was bootstrapped from v0.app (`metadata.generator: 'v0.app'`); much of `components/ui` and the marketing components are generated scaffolding.
- Demo-specific code lives under `components/demo/` (UI) + `components/demo/lib/` (logic); Shopify-mock code under `components/shopify/`. API routes under `app/api/`.
