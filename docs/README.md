# Blackwell Documentation

Blackwell is an AI store manager for direct-to-consumer brands. This repo is the **marketing site** (`/`) plus an embedded, runnable **interactive investor demo** (`/demo`) and the **storefront it generates** (`/store`). The owner talks to one agent in plain language; the agent operates the store by calling tools. There is no Shopify code (removed) and no static walkthrough page.

These docs describe what currently exists in the code. Read them in roughly this order.

## Start here

| Doc | What it covers |
| --- | --- |
| [overview.md](./overview.md) | What Blackwell is, what's in this repo, the three-tab interactive demo, the photo-intake setup, the guided flow, and the honesty principle. |
| [getting-started.md](./getting-started.md) | Install, run, configure (`OPENAI_API_KEY` is optional), type-check, and the project layout. |

## How it works

| Doc | What it covers |
| --- | --- |
| [architecture.md](./architecture.md) | The big picture: one in-memory store backing both the agent's tools and the dashboard, the data flow, and the API routes. |
| [agent.md](./agent.md) | The agent loop: the deterministic guided router (build, enrich, restock, audit), the "yes"-to-nudge advance, the photo-intake setup, and the OpenAI tool-use path for off-script messages. |
| [geo-engine.md](./geo-engine.md) | The AI-visibility (GEO) engine: the five scored dimensions, letter grades, what `optimize_geo` writes, and the verifiable score that finishes around A- / 90. |

## The surfaces

| Doc | What it covers |
| --- | --- |
| [demo-ui.md](./demo-ui.md) | The `/demo` three-tab dashboard (SMS, Storefront, Dashboard), the shared conversation, the adaptive analytics column, and the canonical demo flow. |
| [routes-and-api.md](./routes-and-api.md) | Reference for every page, API endpoint, and artifact route, with request/response shapes and pre/post-enrich behavior. |
| [marketing-site.md](./marketing-site.md) | The landing page at `/`: its section components, the root layout (fonts, metadata, analytics), and Tailwind v4 styling. |

## The one thing to know

The demo's entire state is a **single in-memory object** pinned to `globalThis` (`components/demo/lib/state.ts`), the source of truth for both the agent's tools and every dashboard card. No database, no auth, single tenant (Wren Coffee Co. from `seed.ts`). The **GEO audit score is a real rubric** computed from that state, and `optimize_geo` writes **real artifacts** (`/llms.txt`, `/sitemap.xml`, `/robots.txt`, JSON-LD on `/store`) you can verify in a browser. The only simulated parts are the natural-language routing in the deterministic guided path and the artificial per-tool latency, both called out in [agent.md](./agent.md).
