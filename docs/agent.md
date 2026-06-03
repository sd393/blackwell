# The Agent & Tools

How Blackwell turns a store owner's plain-English message (or a batch of product photos) into store actions. The guided demo flow runs deterministically first, and only genuinely off-script messages fall through to the live model. This covers the agent loop, the deterministic router, the guided next-step logic, and the five tools.

## Two layers, two files

The agent lives in two files:

- `components/demo/lib/agent.ts` — the entry point (`runAgent`), the deterministic router (`routeGuided`), the guided next-step logic (`nextStep`), the photo-intake handling, the system prompt, and the live OpenAI loop (`runWithOpenAI`).
- `components/demo/lib/tools.ts` — the five tools, their JSON schemas, the dispatcher (`runTool`), and the artificial per-tool latency.

The tools mutate and read a single in-memory `StoreState` (`components/demo/lib/state.ts`). The dashboard cards render from that same state, so any tool call is immediately visible in the UI.

## Deterministic first, live model second

The demo's core flow is build -> enrich -> restock -> audit. That flow is handled deterministically in `agent.ts` so it's reliable on stage. The live OpenAI model is only used for messages the router does not recognize.

This split exists because the live model proved unreliable for driving the demo: it skipped tools, chained extra ones, or asked clarifying questions instead of acting. The deterministic router maps plain English to the right tool every time. The tools, the audit score, and the generated files are always real; only the routing of recognized guided messages is deterministic.

## OpenAI, not Anthropic

This demo calls OpenAI's chat-completions API with function calling. The comment in `tools.ts:7-9` is explicit: the prompt's schemas were Anthropic-style `input_schema`, but here they're adapted to OpenAI's `parameters` shape "since the user asked to use OpenAI instead of Anthropic."

The model is read from an env var with a default (`agent.ts:7`):

```ts
const MODEL = process.env.BLACKWELL_MODEL ?? "gpt-4o"
```

The live model loop runs only when `OPENAI_API_KEY` is set, and only for off-script messages.

## `runAgent` — the entry point

`runAgent(history, opts)` (`agent.ts:241`) is what the rest of the app calls. `opts` carries `images?: number`, the count of product photos attached to the latest message. It returns an `AgentResult`:

```ts
interface AgentResult {
  text: string            // the assistant's reply
  snapshot: StateSnapshot // serializable view of current store state
  fallback: boolean       // true when a turn was handled deterministically (no live model call)
}
```

The control flow runs the guided steps in order, and only reaches the live model at the end:

1. **Photo intake** — `images > 0 && !storefront.built`. The owner attached product photos and has no store yet. Sets `storefront.pendingSetup = true` and returns a deterministic classification message from `buildIntakeMessage` that lists the catalog with draft descriptions, asking the owner to confirm. `fallback: true`.
2. **Photo confirm** — `storefront.pendingSetup && !storefront.built && isAffirmative(lastUser)`. The owner confirms the intake. Clears `pendingSetup`, calls `build_storefront`, and reports the store is live with the product count plus the next-step nudge. `fallback: true`.
3. **Photos but already built** — `images > 0 && storefront.built`. Returns a short note that the store is already live and lists what it can do instead. `fallback: true`.
4. **Guided router** — calls `routeGuided(history)`. If it returns non-null, that string is the reply. `fallback: true`.
5. **Live model** — only if the router returned `null` and `OPENAI_API_KEY` is set, call `runWithOpenAI`. `fallback: false`. Errors are caught and logged, then fall through to step 6.
6. **Generic fallback** — a menu of what the agent can do (set up the store, enrich product data, restock, run an audit). `fallback: true`.

So `fallback: true` means the turn was handled deterministically; `fallback: false` means the live model produced the reply.

## `routeGuided` — the deterministic router

`routeGuided(history)` (`agent.ts:131`) is the deterministic router (formerly `runFallback`). It returns `string | null`. A non-null string is the reply; `null` means "this is not a recognized guided message, let the live model handle it."

It reads the last user message, lowercases it, and recognizes:

- **Bare affirmative** — `^yes / sure / do it / go ahead / ok / ...` with no other intent words and no number present. Runs the **current** next step via `nextStep(state).action` (enrich, restock, or audit). This is what makes "yes" do whatever Blackwell just offered (`agent.ts:151-156`).
- **Build** — `wantsBuild` matches set-up/launch verbs near store/shop nouns. Runs `build_storefront` only if the store isn't already built (`agent.ts:159-162`).
- **Enrich** — `wantsEnrich` matches enrich/optimize/improve verbs, "product data," or "add/write/generate" near origin/roast/tasting/metafield/description/schema. Calls `doEnrich` (`agent.ts:165`).
- **Inventory restock/set with a number** — a number is present plus a restock stem (`restock`, `units`, `received`, `add`, `more`, `+`) or a set phrase (`set`, `now have`, `change to`). Guesses the product with `guessProduct`, defaulting to the low item, and applies `set` vs `adjust` (`agent.ts:168-177`).
- **Restock without a number** — a restock stem with no number ("restock the espresso", "restock it"). Targets the named product, or the low item, and adds +100 (`agent.ts:180-188`).
- **Low stock** — `wantsLow` matches "running low / out of stock / reorder / what's low / anything low" and calls `check_inventory` with `lowStockOnly: true` (`agent.ts:191-196`).
- **Audit** — `wantsAudit` matches visibility/GEO/SEO/score/ChatGPT/Perplexity keywords, but **only when `wantsEnrich` is false**, so an enrich request never triggers the audit branch. Calls `doAudit`, the finale (`agent.ts:199`).
- **Build when already built** — if the message means "build" but the store exists, it says the storefront is already live instead of rebuilding (`agent.ts:201-203`).

Anything else returns `null`.

## `nextStep` — the guided progression

`nextStep(state)` (`agent.ts:92`) derives the guided next step from current state: build -> enrich -> restock the low item -> audit -> done. It returns `{ action, nudge }`:

```ts
function nextStep(s: StoreState): { action: "enrich" | "restock" | "audit" | null; nudge: string }
```

- Not built yet -> `{ action: null, nudge: "" }`.
- Built but not optimized -> `enrich`, nudge offering to add origin, roast level, and tasting notes.
- A product at or below its low-stock threshold -> `restock`, nudge naming the low product and its count.
- No audit yet -> `audit`, nudge offering an AI-visibility audit.
- Otherwise -> `{ action: null, nudge: "" }`.

The `nudge` string is appended to deterministic replies so Blackwell always guides the owner toward the next step. A bare "yes" runs `nextStep(state).action`, so the owner can advance the whole flow just by agreeing.

## Shared action helpers

Three helpers back both the explicit-keyword paths and the bare-"yes" path, so each action behaves identically however it's triggered:

- **`doEnrich`** (`agent.ts:108`) — calls `optimize_geo`, then reports the enriched product count and the published machine-readable layer (schema, llms.txt, sitemap), with the next-step nudge appended. **It enriches but does not audit.**
- **`doRestockLow`** (`agent.ts:114`) — restocks the low item by +100 and reports the new count. If nothing is low, it says so.
- **`doAudit`** (`agent.ts:123`) — calls `get_visibility`. This is the finale: it scores the enriched store (around A-/90) and reports the score, grade, and summary. It refuses if no storefront is built yet, telling the owner to set up the store first.

**Important:** enriching (`optimize_geo`) no longer runs the audit. The audit (`get_visibility`) is a separate, final step. This keeps audit and enrich as visually distinct moments in the demo, since the dashboard animates a real before -> after score that only works if the two steps stay distinct.

## Photo intake

When the owner attaches product photos to set up the store, the agent "classifies" them and lists draft listings for confirmation. The classification is deterministic (mapped to the catalog) so the rest of the demo stays coherent.

- `isAffirmative(text)` (`agent.ts:232`) matches yes/sure/publish/do it/build/confirm and similar, used to detect the confirmation after intake.
- `buildIntakeMessage(state)` (`agent.ts:236`) lists each product as `**Name** ($price): description` and asks the owner to confirm publishing.

The intake sets `storefront.pendingSetup = true`; the confirmation clears it and builds the store. To make this layer live, swap in a real vision call against the attached images.

## The live loop — `runWithOpenAI`

`runWithOpenAI(history)` (`agent.ts:45`) is a standard tool-use loop, capped at `MAX_TURNS = 6` (`agent.ts:8`). It only runs for off-script messages the router did not recognize:

1. Build the message list: the system prompt, then the chat history mapped to `{ role, content }`.
2. Each turn, call `chat.completions.create` with `model`, `max_tokens: 1024`, the messages, and `tools: TOOLS`.
3. Push the model's reply onto the message list. If it made **no** tool calls, return its text — the turn is done.
4. Otherwise, run each tool call through `runTool`, push a `tool` message with the result keyed by `tool_call_id`, and loop.
5. If the loop hits `MAX_TURNS` without a plain reply, it returns `"Done. The latest's on your dashboard."` (`agent.ts:81`).

Tool arguments come back as a JSON string. The loop parses them and defaults to `{}` on a parse failure (`agent.ts:70-75`); all five tools tolerate empty input, so a malformed argument blob never crashes the turn.

## The system prompt

`BLACKWELL_SYSTEM_PROMPT` (`agent.ts:10-22`) sets the persona: the store manager for the active brand who runs the store by calling tools. Key constraints:

- **Employee voice.** Text back like a real employee texting their boss, not like a chatbot or assistant. Short and specific, usually one or two sentences. No greetings, no sign-offs, no "happy to help," no "as an AI," never introduce yourself.
- **No chatbot phrasing and no em dashes.** Plain words, not marketing. The prompt explicitly says "Never use em dashes."
- **Guided flow.** The prompt describes the same one-step-at-a-time flow the router enforces: build, then enrich (`optimize_geo`, which "does NOT run the audit"), then restock any low product, then the audit (`get_visibility`) as the final step, run only when asked.
- **No overclaiming.** Making a store readable to AI is not the same as instantly showing up in ChatGPT or Perplexity; real visibility follows as crawlers re-index, and the agent should say so if it comes up.

The active brand name is interpolated into the prompt via `getStateBrandName()` (`agent.ts:24-30`), which reads `getState().brand.name` and falls back to `"the active brand"` if state isn't ready.

## The five tools

All five live in `TOOLS` (`tools.ts:10-70`) in OpenAI function shape. Three take no arguments; two operate on inventory.

### `build_storefront`

No parameters. Flips the storefront live for the active brand. `runTool` dispatches to `buildStorefront()` (`components/demo/lib/storefront.ts:8`), which sets `storefront.built = true` and returns `{ built, url, productCount }`. The actual HTML is rendered separately at `/store` from the same state — this tool just flips the flag.

### `get_visibility`

No parameters. Audits the live storefront's AI legibility and returns a 0-100 score with a per-dimension breakdown and findings. `runTool` calls `auditVisibility()` and persists the result to `state.lastAudit` so the dashboard shows the score (`tools.ts:120-124`). This is the demo's finale; on the enriched store it scores around A-/90.

### `optimize_geo`

No parameters. The enrich-only tool. It rewrites each product's description, writes structured metafields (origin, roast level, process, tasting notes), injects Product + Organization JSON-LD, and publishes `llms.txt`, `sitemap.xml`, and an AI-friendly `robots.txt`. **It does NOT run the audit** (`tools.ts:34`). `runTool` dispatches to `optimizeGeo()`.

### `update_inventory`

Parameters: `product` (required, name or id), and one of `adjust` (relative, e.g. `+100` on restock) or `set` (absolute count). `runTool` resolves the product with `findProduct` — a tolerant matcher that tries exact id, exact name, substring either direction, then id substring (`tools.ts:91-100`). On no match it returns an `error` plus the full product list. Stock is floored at 0 and rounded. Returns `{ updated }` with a public view of the product.

### `check_inventory`

Optional parameter `lowStockOnly` (boolean). Returns current stock for all products (or just the low ones), flagging anything at or below its `lowStockThreshold`. Returns `{ items, lowStockCount }`.

## `runTool` — dispatch and latency

`runTool(name, input)` (`tools.ts:114`) is a plain switch over the tool name. It is the single place tool calls land, whether they come from the deterministic router or the live model loop. Before dispatching, it sleeps for an artificial per-tool delay (`tools.ts:79-85`):

```ts
const LATENCY: Record<string, number> = {
  build_storefront: 1500,
  get_visibility: 1100,
  optimize_geo: 2400,
  update_inventory: 600,
  check_inventory: 450,
}
```

This latency is deliberate and is the one place the tool layer fakes anything about timing. The comment is honest about why (`tools.ts:76-78`): each action should read as real work happening — building a store, restructuring data for GEO — rather than an instant flip, so on stage the dashboard shows a working state and the cards settle. The numbers are tuned for a live demo, not the actual cost of the operation (which is near-instant in-memory work).

## The key invariant: only the routing is deterministic

Across both paths — deterministic router or live model — the generated files and the audit score are real. When the router decides "this is an enrich request," it still calls the real `optimizeGeo()`, which writes real `llms.txt`, `sitemap.xml`, `robots.txt`, real metafields, and real JSON-LD into state. The audit score is computed by the rubric in `components/demo/lib/geo.ts` from actual signals in that state (are the artifacts present? is the copy entity-rich? does robots.txt name the AI crawlers?). The before -> after numbers the owner sees are genuine.

The simulation is confined to two well-marked places: which tool to call for a recognized guided message (the deterministic router) and how long each tool pretends to take (the `LATENCY` map). Everything else, including the live model loop for off-script messages, is real.
