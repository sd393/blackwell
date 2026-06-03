# Project Overview

Blackwell is a marketing site plus an embedded investor demo of an AI store manager for direct-to-consumer brands; this doc explains what the product is, what lives in this repo, how the interactive demo flows, and how it stays honest.

## What Blackwell is

Blackwell is an AI store manager for DTC brands. The pitch: the owner talks to **one agent** in plain language, and the agent operates the store by calling tools behind the scenes, building the storefront, restructuring product data so AI search engines can read it, and tracking inventory. The owner never opens a settings page.

The product bet is the inverse of a "mentor" assistant. Per `blackwell_summary_doc.txt`, the company is betting that owners want to make the strategic decisions themselves while the AI automates the mundane, unglamorous operational work (storefront builders, inventory management, 3PL, EDI, customer service) that fragments across a web of tools today. The first wedge is GEO (Generative Engine Optimization): making a store legible to AI answer engines and shopping agents, because it is the first thing customers ask for and it produces the product data that later powers analytics and inventory management.

This repo does not contain that full product. It contains the marketing site and a scoped, runnable **demo** of the GEO plus storefront plus inventory slice.

## What this repo is

A Next.js app (React 19, TypeScript, Tailwind v4, see `package.json`) with three surfaces:

- **`/` the marketing site.** Landing-page sections composed in `app/page.tsx`.
- **`/demo` the interactive investor demo.** A single client component, `components/demo/Dashboard.tsx`, rendered by `app/demo/page.tsx`. This is the heart of the repo.
- **`/store` the generated storefront.** A server-rendered page (`app/store/page.tsx`) that reads the same in-memory store state the agent mutates. It starts empty and fills in once the agent builds it.

There is **no Shopify code** in this repo. An earlier version integrated with Shopify; it was removed in a refactor. Everything the demo does runs against a single in-memory state module, not an external commerce platform.

There is also **no static walkthrough page**. The demo is the live, interactive dashboard described below.

The app's global shell is `app/layout.tsx`: Geist fonts, global styles, and Vercel Analytics in production only.

## The demo

`/demo` is a three-tab dashboard. The tabs are defined in `components/demo/Dashboard.tsx` and switch the main view without navigation:

- **SMS** the default view. `SmsPanel`, an iMessage-style phone mockup that "texts" Blackwell. This frames the product the way it is pitched: the owner texts their store manager.
- **Storefront** `StorePreview`, a live preview of the generated `/store`.
- **Dashboard** a detailed chat thread (`ChatPanel`) alongside minimalist analytics that appear adaptively (see below).

All three tabs share one conversation thread and one store state, so an action taken in SMS shows up in the Storefront and Dashboard tabs immediately.

The seeded tenant is **Wren Coffee Co.** (`components/demo/lib/seed.ts`), six coffee products. Descriptions are deliberately thin pre-enrichment so there is real copy to enrich, and the Espresso Blend starts at 8 units (below its threshold of 20) so an inventory-low query has something to flag.

### Setting up the store

Blackwell opens with a contextual greeting: "You don't have a storefront yet. Want me to set one up? Send a few product photos and I'll build it from those, or just tell me to set it up." There are two ways in:

- **Attach product photos.** The phone's paperclip opens an in-app camera roll picker (`components/demo/PhotoPicker.tsx`, pre-loaded with the demo's product photos). The owner attaches a few; Blackwell "classifies" them, lists draft product descriptions, and asks to confirm. A "yes" builds the storefront. The classification is deterministic (mapped to the seeded catalog) so the rest of the demo stays coherent.
- **Just say "set up my store".** The agent calls `build_storefront` directly.

### The guided flow after setup

Once the store is built, Blackwell nudges the owner through the canonical flow one step at a time, suggesting the next step after each. A bare "yes" advances to whatever Blackwell just offered (`components/demo/lib/agent.ts`, `nextStep`):

1. **Enrich product data** `optimize_geo` rewrites each product's copy and writes structured metafields (origin, roast level, process, tasting notes), then publishes the machine-readable layer (Product plus Organization JSON-LD, `llms.txt`, `sitemap.xml`, AI-friendly `robots.txt`). Enriching does **not** auto-run the audit.
2. **Restock the low item** the Espresso Blend is flagged as low; `update_inventory` brings it back up.
3. **AI-visibility audit** the finale. `get_visibility` audits the already-enriched store against the five-dimension rubric and reports a score around **A- / 90**, with per-dimension findings.

The core flow is deterministic so it is reliable on stage. Genuinely off-script messages fall through to the live OpenAI model (when `OPENAI_API_KEY` is set), which uses the same real tools.

### The adaptive dashboard

The Dashboard tab reveals only what the owner has asked for (`components/demo/Dashboard.tsx`):

- Before the store is built, it shows nothing but a **"No store yet"** prompt pointing to the SMS tab.
- After build, it reveals the product catalog (price and stock) plus product-count and inventory stats.
- After enrich, it adds the structured-metafield count and per-product field counts.
- After the audit, it reveals the AI-visibility grade stat and the full audit scorecard.

### The score is real, the routing can be mocked

The visibility score is a deterministic rubric audit of the *actual* generated storefront state, not a hardcoded animation. `components/demo/lib/geo.ts` is explicit about this: each dimension's earned points are computed from real signals (are the artifacts present, is the copy entity-rich, does `robots.txt` welcome AI crawlers). Because `optimize_geo` writes real files into state, the audit scores high for reasons you can verify by viewing `/store` source (JSON-LD) and opening `/llms.txt`, `/sitemap.xml`, and `/robots.txt` (route handlers under `app/`).

Two things in the demo are deliberately not real, and the code says so:

- **Artificial tool latency.** `components/demo/lib/tools.ts` adds a fixed delay per tool (for example `optimize_geo` sleeps 2400ms) so each action reads as work happening rather than an instant flip. This is staging, not real processing time.
- **The deterministic guided router.** The agent loop (`components/demo/lib/agent.ts`) routes the core flow deterministically with keyword and "yes"-to-nudge rules; off-script messages use OpenAI tool-calling when `OPENAI_API_KEY` is set. Only the natural-language *routing* is mocked in the deterministic path, the same real tools run, and the score and generated files stay real.

## The honesty principle

Blackwell makes a store *maximally legible to AI today*. It does **not** make a brand-new store appear inside ChatGPT or Perplexity instantly. Real-world visibility follows as crawlers re-index over time.

This is not buried, the UI and the agent say it out loud. The system prompt instructs the agent not to oversell: "Making the store readable to AI is not the same as instantly showing up in ChatGPT or Perplexity; real visibility follows as crawlers re-index" (`components/demo/lib/agent.ts`). What the code does (restructure a store so AI can read it) is distinct from what no tool can promise (instant placement in someone else's index).

## Company context (brief)

From `blackwell_summary_doc.txt`: Blackwell is positioned as "The AI Store Manager." Early traction noted in the doc is a handful of paying pilots at a $1,000 one-time fee with the option to expand into monthly contracts, sourced through cold outreach. The contrarian bets against Shopify's Sidekick are (1) owners want to keep strategy and offload grunt work, and (2) Blackwell will build the unglamorous integrations (EDI, 3PL, returns, customer service) that an incumbent will not touch. The stated tech direction includes Playwright-based web automations and GEO primitives (`robots.txt` / `llms.txt`, schemas, PDPs). Treat these as pitch context, not a description of code in this repo, the repo implements the GEO plus storefront plus inventory demo slice only.

## Where to go next

- **`docs/getting-started.md`** install, env setup (`OPENAI_API_KEY`, optional `BLACKWELL_MODEL`), and running the demo locally, including running without a key.
- **`docs/architecture.md`** the agent loop, the in-memory state module, the tools, and the API routes.
- **`docs/agent.md`** the agent loop in depth: the guided router, the OpenAI tool-use path, and the photo-intake setup flow.
- **`docs/demo-ui.md`** the three-tab dashboard components and how state flows into the cards.
- **`docs/geo-engine.md`** the five-dimension visibility rubric, how `optimize_geo` writes real artifacts, and how to verify the score.
