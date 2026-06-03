# The Interactive Demo UI

The `/demo` route is a single-page, three-tab dashboard where you talk to Blackwell, an AI store manager, and watch one shared conversation drive an SMS view, a live storefront preview, and an adaptive dashboard. You type (or tap a suggestion), the message hits a real agent endpoint, tools mutate server-side store state, and the UI re-renders from that state.

## What `/demo` is

`app/demo/page.tsx` is a thin wrapper that renders one component:

```tsx
import { Dashboard } from "@/components/demo/Dashboard"

export default function DemoPage() {
  return <Dashboard />
}
```

Everything lives in `components/demo/Dashboard.tsx` (a `"use client"` component). There is no static walkthrough page; the demo is fully interactive.

The palette is warm cream throughout: page background `#FAF9F6`, card borders `#EBE9E2`, ink `#1B1A17`, muted text `#8B887F`.

## The three tabs

`Dashboard.tsx` tracks a `view` state of type `"sms" | "storefront" | "dashboard"`, and `sms` is the default (`Dashboard.tsx`, `useState<View>("sms")`). A `Segmented` control in the header switches between them. The order and labels are:

```ts
const VIEW_ORDER: View[] = ["sms", "storefront", "dashboard"]
const VIEW_LABELS = { sms: "SMS", storefront: "Storefront", dashboard: "Dashboard" }
```

### SMS (default)

`components/demo/SmsPanel.tsx` renders an iMessage-style phone mockup. It is a second view of the exact same conversation the Dashboard chat drives; the same `messages`, `busy`, and `onSend` props are passed straight through.

The phone chrome is purely cosmetic. It draws a black phone body, a dynamic island, a status bar pinned to `9:41`, full signal/wifi/battery icons, a contact header for "Blackwell", and a home indicator. Outgoing messages are blue gradient bubbles; Blackwell's replies are gray. Bubbles use `whitespace-pre-wrap`, so multi-line replies keep their line breaks. A typing indicator (three bouncing dots) shows while `busy`. The panel shows a `Read 9:41 AM` / `Delivered` receipt on the last user message.

None of this is a real SMS provider. The file says so directly: "Nothing here is wired to a real SMS provider; the phone chrome is simulated." Sending from the phone calls the same `onSend` that posts to `/api/agent`.

### Storefront

`components/demo/StorePreview.tsx` renders a live preview of the actual storefront, built from the same snapshot the agent mutates. It wraps the preview in faux browser chrome (three dots, a lock icon, the brand URL `wrencoffee.com/store`) to signal "this is your real, live store."

Before the store is built, it shows an empty state with ghost shelves and a prompt to open the SMS tab and ask Blackwell to "set up my store." Once `storefront.built` is true, it renders the brand hero plus a product grid. Each `ProductCard` shows the product image, name, price, an in-stock / out-of-stock pill, and the description; once optimized, the description switches from `line-clamp-2` to `line-clamp-4` to reveal the enriched copy. When `optimized` is true it also shows a `GEO-optimized · schema + llms.txt live` badge and an "Open" link to the real `/store` route.

### Dashboard

The Dashboard tab is a two-column layout. On wide screens it is a 5-column grid: chat on the left (2 cols, sticky) via `ChatPanel`, the adaptive surface on the right (3 cols). See "The adaptive dashboard" below.

## The contextual intro: Blackwell greets first

The owner does not text first. `messages` starts with a single `WELCOME` assistant bubble (`Dashboard.tsx`):

> You don't have a storefront yet. Want me to set one up? Send a few product photos and I'll build it from those, or just tell me to set it up.

So both the SMS phone and the Dashboard chat open with Blackwell already greeting the owner and offering the two ways to start (attach photos, or just say the word).

## Attaching product photos: the paperclip and the mock camera roll

Both `SmsPanel` and `ChatPanel` have a paperclip button next to the message input. There is no OS file picker. Clicking the paperclip opens `components/demo/PhotoPicker.tsx`, an in-app mock camera roll rendered as an overlay inside the panel that opened it.

`PhotoPicker` is pre-loaded with the `/public/coffee` product photos, exposed as `CAMERA_ROLL`:

```ts
export const CAMERA_ROLL = [
  "/coffee/dark-roast.jpg",
  "/coffee/house-blend.jpg",
  "/coffee/espresso.jpg",
  "/coffee/yirgacheffe.jpg",
  "/coffee/huila.jpg",
  "/coffee/decaf.jpg",
]
```

It styles itself like the iOS photos picker: a "Recents" header with Cancel and a "Select all" toggle (which becomes "Clear" once everything is selected), a grid of selectable thumbnails with check badges, and a footer button that reads "Add N photos" (or "Select photos" when nothing is picked). Confirming calls `onAdd(selected)` and closes.

Picked photos land in the panel's `pending` array and render as small removable thumbnails above the input. On send, they are passed as the `images` argument and render as a 3-column thumbnail grid inside the outgoing message bubble.

## Shared conversation: one `messages` array, one `send(text, images?)`

This is the core of the demo. `Dashboard.tsx` owns:

- `messages: ChatBubble[]`, starting with the single `WELCOME` assistant bubble.
- `busy: boolean`, true while a request is in flight.
- `send(text, images?)`, the one function that posts to the agent.
- `snapshot: StateSnapshot | null`, the rendered store state.

Both `SmsPanel` and `ChatPanel` receive the same `messages`, `busy`, and `onSend={send}`. They mirror each other: send from the phone and the dashboard chat updates, and vice versa.

`ChatBubble` (defined in `ChatPanel.tsx`) carries an optional `images?: string[]` (object URLs of attached product photos) and an optional `animate?: boolean` (typewriter reveal):

```ts
export interface ChatBubble {
  id: string
  role: "user" | "assistant"
  content: string
  images?: string[]
  animate?: boolean
}
```

`send(text, images?)` does this:

1. Append the user's message (with any `images`) to `messages`. A message with only photos and no text is allowed.
2. Build history, drop the welcome bubble, and POST it to `/api/agent`, sending the message roles/contents plus the count of attached images:

```ts
fetch("/api/agent", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    messages: history.map(({ role, content }) => ({ role, content })),
    images: images?.length ?? 0,
  }),
})
```

3. Append the assistant reply (`data.text`, marked `animate: true` for the typewriter).
4. If the response carries a `snapshot`, replace the rendered state. That is what makes the dashboard surface and storefront update.

A network failure appends a "Network glitched. Try that again." bubble instead of crashing.

## The adaptive dashboard

The right column of the Dashboard tab shows only what the owner has asked for. Nothing appears before the relevant step runs.

### Blank state: "No store yet"

Until `storefront.built` is true, the right column shows only a dashed-border "No store yet" prompt that points the owner to the SMS tab to set the store up (attach photos or just say the word). No stat tiles, no cards.

### After build

Once the store is built, the column shows:

- Two stat tiles: **Products** (catalog count, "in catalog") and **Inventory** (total units in stock, "units in stock").
- A `StorefrontCard` and a `ProductsCard`.

`components/demo/StorefrontCard.tsx` shows storefront status: a green/gray dot with "Live" or "Idle", the store URL (a link to `/store` once built), and a one-line state: `schema · llms.txt · sitemap ready` when optimized, `Published, not yet AI-optimized` when built, `Not published yet` otherwise.

The `ProductsCard` (defined in `Dashboard.tsx`) lists each product with its price and stock. Any product at or below its `lowStockThreshold` gets an amber "Low" pill. With the seed data, the Espresso Blend (stock 8, threshold 20) starts low on purpose so "anything running low?" has something to flag.

### After enrich (optimized)

Once `storefront.optimized` is true, the column gains:

- A **Metafields** stat tile (total structured fields across products, "structured fields").
- In the `ProductsCard`, a per-product `N structured fields in schema` line under each product name.

### After the audit

Once `snapshot.audit` exists, the column gains:

- An **AI visibility** stat tile showing the letter grade and `<score> / 100`.
- The `AuditScorecard` (rendered above `StorefrontCard`).

### AuditScorecard

`components/demo/AuditScorecard.tsx` is the AI Visibility Scorecard. Until an audit has run it shows an empty state nudging you to ask "Are we showing up in AI search?". Once `snapshot.audit` exists it shows:

- A large letter grade and a count-up composite score (eased over ~900ms via `useCountUp`).
- A before/after badge when `previousScore` is set, showing the jump.
- Five dimension rows (Discoverability, Quotability, Recommendability, Transactability, Reputation), each with an `earned / weight` ratio, a colored progress bar, a "what it measures" line, and a finding.
- A competitive-position table comparing this store against three fictional roasters (`Drift Coffee`, `Cardinal Roasters`, `Harbor & Vine`).

The colors shift maroon to amber to green with the score (`toneFor`), so a failing audit reads red and an optimized one reads green. The competitor set is explicitly fictional. The scores are not hardcoded: the audit engine (`components/demo/lib/geo.ts`) computes each dimension's `earned` value from real signals in the store state (is the storefront built, are `llms.txt` / sitemap / AI-friendly `robots.txt` present, do products have metafields, how entity-rich is the copy). That is why a re-audit after optimization rises for verifiable reasons.

## ChatPanel: suggestions and typewriter

`components/demo/ChatPanel.tsx` is the dashboard's detailed text thread.

When the conversation is at its start (`messages.length <= 1`), it shows four suggestion chips you can tap to send:

1. "Set up my store for Wren Coffee Co."
2. "Are we showing up in AI search?"
3. "We just restocked dark roast, 100 units."
4. "Anything running low?"

Assistant bubbles marked `animate` reveal character-by-character via `TypewriterText`, a lightweight stand-in for streaming. It reveals over ~90 steps at 16ms, then snaps to formatted markdown so half-formed links never flash. A module-level `typedMessageIds` set ensures each message only types out once: switch tabs and back, and the full text is already there.

Both `ChatPanel` and `SmsPanel` render assistant text through `components/demo/Markdown.tsx`, a deliberately tiny renderer that handles only links `[text](url)`, bold `**text**`, and bare http(s) URLs (shown without the protocol/trailing slash). Anything else is emitted as plain text. It is just enough to render the agent's occasional emphasis and links cleanly without pulling in a markdown library. Both panels' bubbles use `whitespace-pre-wrap` so multi-line replies keep their line breaks.

## Agent voice

Blackwell texts back like a real employee texting their boss, not like a chatbot. The system prompt (`components/demo/lib/agent.ts`) enforces short, specific replies with no greetings, no sign-offs, no "happy to help", no "as an AI", and no self-introduction. It guides the owner one step at a time and suggests the next step after each one.

## Client-side conversation vs server-side state

The conversation lives only in React state, per browser session. Reload the page and the chat resets to the welcome bubble; it is never persisted.

The store state is the opposite: it lives in-memory on the server, pinned to `globalThis` so it survives Next dev hot-reload and is shared across route handlers (`components/demo/lib/state.ts`). So if you build and optimize the store, then reload `/demo`, the chat is gone but the storefront, audit, and inventory are still there (the dashboard re-fetches them from `/api/state` on mount). The Reset button wipes the store back to seed.

## The Reset button

In the header, Reset POSTs to `/api/reset`, which calls `resetState()` to restore the seed store on the server, then sets the returned snapshot and clears the chat back to the welcome bubble. The icon spins while resetting.

## The guided flow / canonical script

The agent runs the core flow deterministically (`routeGuided` in `components/demo/lib/agent.ts`) so it is reliable on stage; genuinely off-script messages fall through to the live model. A bare "yes" (or "sure", "ok", "do it", etc.) advances to whatever Blackwell just offered, so the whole story can be walked with one keyword per step.

The canonical script, in order:

1. **Set up the store.** Say "set up my store" (or attach product photos via the paperclip). When photos are attached, Blackwell lists the draft lineup and asks you to confirm; a "yes" then builds it. Either way `build_storefront` runs, the storefront comes online, and Blackwell suggests enriching the product data next.
2. **Enrich the product data** ("yes", or "enrich my product data"). `optimize_geo` rewrites each product's copy and writes structured metafields (origin, roast level, process, tasting notes) plus the machine-readable layer (JSON-LD, `llms.txt`, sitemap, AI-friendly `robots.txt`). It does not run the audit. Blackwell then points out the low-stock item and offers to restock it.
3. **Restock the low item** ("yes", or "restock the espresso"). The seeded Espresso Blend (stock 8) is the low item; `update_inventory` adjusts it up by 100. With nothing low, Blackwell offers to run the AI-visibility audit.
4. **Run the AI-visibility audit** ("yes", or "are we showing up in AI search?"). This is the finale. `get_visibility` scores the already-enriched store; an optimized store lands around A- / 90. The AI-visibility stat tile and the `AuditScorecard` appear, animating the before/after jump.

A quick "anything running low?" can be asked at any point and routes to `check_inventory` without advancing the flow.

### Artificial tool latency

Each tool sleeps before returning, by design, so each action reads as real work rather than an instant flip (`components/demo/lib/tools.ts`):

```ts
const LATENCY = {
  build_storefront: 1500,
  get_visibility: 1100,
  optimize_geo: 2400,
  update_inventory: 600,
  check_inventory: 450,
}
```

During that wait, the chat and phone show the typing dots (`busy` is true).

## Legacy / unused components

Two components are still in the tree but are not rendered by `/demo`:

- `components/demo/AnalyticsDashboard.tsx`
- `components/demo/VisibilityCard.tsx`

`Dashboard.tsx` does not import either one; the dashboard surface is built from `Stat`, `AuditScorecard`, `StorefrontCard`, and `ProductsCard`. Treat the two legacy files as dead code unless you intend to revive them. (The earlier `StaticDemo`, `Reveal`, and `demoData` pieces were deleted.)
