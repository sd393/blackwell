# Marketing Site

The landing page at `/` is a single-route, static marketing page composed of eight stacked section components, rendered inside a dark-themed root layout.

## Overview

The page lives in `app/page.tsx`. It exports one `Home` component that stacks every section in document order inside a `<main className="min-h-screen">`:

```tsx
<Navigation />
<Hero />
<Problem />
<HowItWorks />
<Features />
<SocialProof />
<FinalCta />
<Footer />
```

Each section is its own component under `components/`. Only `Navigation` is a client component (`"use client"` for scroll and mobile-menu state); the rest are server components that render static markup. The page has no data fetching, no props, and no routing logic beyond anchor links.

The brand on the page is "Blackwell" / "Blackwell Enterprises," positioned as a Generative Engine Optimization (GEO) product. The copy throughout is marketing copy for that positioning — the stats and metrics it shows are illustrative content baked into the components, not live data.

## Root layout

`app/layout.tsx` wraps every route.

- **Fonts.** It imports `Geist` and `Geist_Mono` from `next/font/google` with the `latin` subset. Note the imports are assigned to `_geist` / `_geistMono` and are not otherwise referenced — the font *families* are actually wired up in CSS (see Styling below), not through Next's font className. The `<body>` uses `font-sans antialiased`.
- **Metadata.** `metadata` sets the title `Blackwell Enterprises | Generative Engine Optimization`, a GEO-focused description, `generator: 'v0.app'`, and an `icons` block. Icons resolve a light/dark 32x32 PNG by `prefers-color-scheme`, an SVG fallback (`/icon.svg`), and an `apple` touch icon (`/apple-icon.png`).
- **Theme.** `<html>` and `<body>` both pin `bg-background` (and `text-foreground` on the body), so the dark palette applies before any section renders.
- **Analytics.** `@vercel/analytics/next`'s `<Analytics />` is rendered only when `process.env.NODE_ENV === 'production'` (`app/layout.tsx:41`). In dev it is omitted.

## Sections

Each section component renders fixed copy and Tailwind markup. They are described here in render order.

### Navigation (`components/navigation.tsx`)

A fixed top header. It tracks scroll position with a `scroll` listener and, past 20px, swaps from transparent to a blurred `bg-background/80` bar with a bottom border (`components/navigation.tsx:18-23`). The brand wordmark "Blackwell" links to `#hero`. Desktop nav items come from the `navItems` array:

```ts
{ label: "Problem",      href: "#problem" }
{ label: "How it Works", href: "#how-it-works" }
{ label: "Features",     href: "#features" }
{ label: "Live Demo",    href: "/demo" }       // the only non-anchor link
{ label: "Contact",      href: "#contact" }
```

"Live Demo" is the link out to the interactive demo route at `/demo`; the rest are in-page anchors. A primary "Get Started" button links to `mailto:hello@blackwell.example`. On mobile (`md:` breakpoint down) the nav collapses to a hamburger that toggles `isMobileMenuOpen`, revealing the same links plus the mailto button; tapping a link closes the menu.

### Hero (`components/hero.tsx`)

The full-viewport opening section (`#hero`). It layers a radial background gradient and a faint CSS grid pattern behind centered content. A pill badge with a pinging dot reads "Generative Engine Optimization." The headline is "Get discovered by **AI answer engines**" (the second phrase in accent color). Subcopy contrasts traditional SEO with GEO. Two CTAs: "Book a Demo" (mailto) and "See How It Works" (anchors to `#how-it-works`). Below, an "Optimize for:" row renders badge chips for `ChatGPT`, `Gemini`, `Perplexity`, `Claude`, and `Amazon Rufus`.

### Problem (`components/problem.tsx`)

Section `#problem`. Eyebrow "The Problem," heading "AI assistants now decide what gets recommended." A three-card stat grid presents illustrative figures — `40%` of product searches starting with AI, `73%` of AI recommendations coming from well-structured brands, and `0%` visibility for most brands. Below the grid, a callout card with a warning icon argues "Traditional SEO isn't enough anymore," explaining that AI models synthesize from many sources rather than crawling sites the way search engines do.

### HowItWorks (`components/how-it-works.tsx`)

Section `#how-it-works`. Eyebrow "How It Works," heading "Three steps to AI visibility." Renders a `steps` array of three numbered cards, each with an inline SVG icon: **01 Track AI Visibility**, **02 Find Gaps**, **03 Take Action**. On large screens a gradient connector line is drawn between cards. Cards have hover states (accent border, shadow).

### Features (`components/features.tsx`)

Section `#features`. Eyebrow "Features," heading "Everything you need for AI visibility." A responsive grid (1 / 2 / 3 columns) of six feature cards from a `features` array, each with an inline SVG icon, title, and description: AI Visibility Tracking, Competitor Share-of-Voice, Product Data Enrichment, GEO Content Generation, Off-Site Discoverability, and Actionable Insights. Cards animate border and icon color on hover.

### SocialProof (`components/social-proof.tsx`)

A bordered band with no `id`. It renders a `metrics` array of four illustrative numbers in a 2/4-column grid: `10M+` AI queries analyzed, `3.2x` avg. visibility increase, `500+` brands optimized, `47%` more AI citations. These are static marketing figures, not computed values.

### FinalCta (`components/final-cta.tsx`)

Section `#contact` — this is the anchor target for the "Contact" nav link. A large rounded card with a radial gradient, heading "Ready to be discovered by AI?", and supporting copy offering a free AI visibility audit. Two CTAs, both `mailto:hello@blackwell.example`: "Book a Demo" and "Contact Sales." A fine-print line reads "Free visibility audit included • No credit card required."

### Footer (`components/footer.tsx`)

A bordered footer with the "Blackwell" wordmark and tagline "Generative Engine Optimization for the AI-first era." A small nav repeats Problem / How it Works / Features anchors plus a Contact mailto link. The copyright line uses `new Date().getFullYear()` for the year, so it updates automatically.

## Styling

Styling is Tailwind CSS v4, configured entirely from `app/globals.css` — there is no `tailwind.config` file (the project uses Tailwind v4's CSS-first config).

- `@import 'tailwindcss';` pulls in Tailwind, and `@import 'tw-animate-css';` adds animation utilities.
- **Color tokens** are defined as OKLCH CSS variables on `:root` (`app/globals.css:6-32`) — `--background`, `--foreground`, `--card`, `--primary`, `--accent`, `--border`, chart colors, `--radius`, and so on. The palette is dark: near-black background (`oklch(0.07 0 0)`), near-white foreground, with a single green-leaning accent (`oklch(0.75 0.15 165)`). This accent is what every section's eyebrow text, badges, and hover states key off of.
- The `@theme inline` block (`app/globals.css:34-65`) maps those variables to Tailwind's color/radius scale (e.g. `--color-accent: var(--accent)`), which is what makes utility classes like `bg-accent`, `text-foreground`, and `border-border` resolve. It also declares the font families: `--font-sans` uses `'Geist'` and `--font-mono` uses `'Geist Mono'` (with fallbacks). This is where the Geist fonts loaded in the layout actually take effect through the `font-sans` class on `<body>`.
- A small `@layer base` block applies the border color and ring outline globally, sets body background/foreground, and enables `scroll-behavior: smooth` on `<html>` — which is what makes the in-page anchor links (`#problem`, `#features`, etc.) scroll smoothly.

The marketing sections themselves are styled with raw Tailwind utilities and inline SVGs; they do not import shadcn components. The `components/ui/*` directory holds shadcn/ui primitives (new-york style, configured in `components.json` with the `lucide` icon library), but those are used by the demo, not by the landing page sections documented here.
