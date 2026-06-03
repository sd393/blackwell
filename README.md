# Blackwell

The Blackwell marketing site **and** an embedded investor demo of Blackwell — an
AI store manager for direct-to-consumer brands. The owner talks to one agent in
plain language; the agent operates the store by calling tools behind the scenes.

- **Landing page:** `/`
- **Live demo (dashboard):** `/demo`
- **Generated storefront:** `/store`

## The demo

One chat thread, three jobs done — the owner never opens a settings page:

1. **"Set up my store for Wren Coffee Co."** → builds a real storefront; the
   Storefront card flips to **Live** with an **Open storefront** link.
2. **"How visible am I in AI search?"** → audits the live storefront against a
   six-dimension rubric (~30/100), then fixes it for real — generates
   `llms.txt`, injects `Product` + `Organization` JSON-LD, enriches the product
   copy, adds `sitemap.xml` and an AI-friendly `robots.txt` — and re-audits
   (~85/100). The card animates the before → after.
3. **"We restocked dark roast — 100 units."** then **"Anything running low?"** →
   inventory updates live; the Espresso Blend is flagged as low.

The score is **real**: it's a deterministic audit of the actual storefront, not
a hardcoded animation. Verify it yourself — view-source on `/store` (JSON-LD),
and open `/llms.txt`, `/sitemap.xml`, and `/robots.txt` before and after step 2.

> **Honesty note:** Blackwell makes a store *maximally legible to AI today* — it
> does not make a brand-new store appear inside ChatGPT/Perplexity instantly.
> Real-world visibility follows as crawlers re-index. The UI says so.

## Architecture

One agent loop (`components/demo/lib/agent.ts`); the three capabilities are
**tools** (`components/demo/lib/tools.ts`) the agent calls. All state is a single
in-memory module (`components/demo/lib/state.ts`, seeded from `seed.ts`) — the
source of truth for both the tools and the dashboard. **Reset demo** re-seeds it
without a server restart. No database, no auth, single tenant.

```
components/demo/
  Dashboard.tsx ChatPanel.tsx VisibilityCard.tsx StorefrontCard.tsx
  InventoryCard.tsx Storefront.tsx
  lib/ state.ts seed.ts agent.ts tools.ts geo.ts storefront.ts types.ts
app/
  demo/page.tsx store/page.tsx
  api/{agent,reset,state,ai-preview}/route.ts
  {llms.txt,sitemap.xml,robots.txt}/route.ts
```

## Setup & run

This project uses **OpenAI** for the agent loop.

1. Copy the env example and add your key (optional — see below):
   ```bash
   cp .env.local.example .env.local
   # then edit .env.local and set OPENAI_API_KEY=sk-...
   ```
   `BLACKWELL_MODEL` is optional and defaults to `gpt-4o`.
2. Install and run:
   ```bash
   pnpm install
   pnpm dev
   ```
3. Open <http://localhost:3000/demo>. Use **Reset demo** to restore the starting
   state between runs.

### Running without a key

The demo is resilient: if `OPENAI_API_KEY` is unset (or a live call fails), a
**deterministic intent-router** fires the right tools from the owner's message,
so the full script still runs on stage. Only the natural-language *routing* is
mocked — the visibility score and every generated file stay 100% real.
