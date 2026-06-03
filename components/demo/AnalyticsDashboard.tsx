"use client"

import {
  ArrowUpRight,
  BarChart3,
  DollarSign,
  Eye,
  MessageSquareText,
  Package,
  Sparkles,
  Store,
  Tags,
} from "lucide-react"
import type { ReactNode } from "react"
import type { StateSnapshot } from "./lib/types"

const GREEN = "#3F9D5A"
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })

/**
 * A deterministic 7-day series seeded off the visibility score, so the demo's
 * charts stay stable across renders (no Math.random) yet scale with the store's
 * actual state — a higher score yields more simulated AI-search appearances.
 */
function buildSeries(seedScore: number, n = 7): number[] {
  const base = Math.max(3, Math.round(seedScore * 0.85))
  return Array.from({ length: n }, (_, i) => {
    const trend = (i / (n - 1)) * 0.35 // gentle upward drift across the week
    const wave = Math.sin((i + seedScore) * 0.7) * 0.1
    return Math.max(0, Math.round(base * (0.8 + trend + wave)))
  })
}

// ── Small presentational pieces ──────────────────────────────────────────────

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-[#EBE9E2] bg-white p-5 ${className}`}>{children}</section>
}

function CardLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B887F]">
      {icon}
      {children}
    </div>
  )
}

function Kpi({
  icon,
  label,
  value,
  sub,
  delta,
}: {
  icon: ReactNode
  label: string
  value: string
  sub?: string
  delta?: number | null
}) {
  return (
    <Card>
      <CardLabel icon={icon}>{label}</CardLabel>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-bold tabular-nums tracking-tight text-[#1B1A17]">{value}</span>
        {delta != null && delta !== 0 && (
          <span className="flex items-center gap-0.5 text-sm font-semibold text-[#3F9D5A]">
            <ArrowUpRight className="h-3.5 w-3.5" />
            {delta > 0 ? "+" : ""}
            {delta}
          </span>
        )}
      </div>
      {sub && <p className="mt-1 text-xs text-[#8B887F]">{sub}</p>}
    </Card>
  )
}

/** Filled area sparkline drawn in normalized viewBox units, stretched to fit. */
function AreaChart({ values }: { values: number[] }) {
  const w = 100
  const h = 40
  const max = Math.max(...values, 1)
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - (v / max) * h * 0.92 - 2])
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ")
  const area = `${line} L ${w} ${h} L 0 ${h} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-32 w-full" aria-hidden>
      <defs>
        <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={GREEN} stopOpacity="0.2" />
          <stop offset="100%" stopColor={GREEN} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#area-fill)" />
      <path
        d={line}
        fill="none"
        stroke={GREEN}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="1.4" fill={GREEN} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs leading-relaxed text-[#A8A498]">{children}</p>
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export function AnalyticsDashboard({ snapshot }: { snapshot: StateSnapshot | null }) {
  if (!snapshot) {
    return (
      <div className="rounded-xl border border-[#EBE9E2] bg-white p-8 text-sm text-[#A8A498]">Loading analytics…</div>
    )
  }

  const { products, audit, storefront, previousScore } = snapshot
  const score = audit?.score ?? 0
  const built = storefront.built
  const optimized = storefront.optimized
  const scoreDelta = previousScore != null ? score - previousScore : null

  const totalUnits = sum(products.map((p) => p.stock))
  const lowCount = products.filter((p) => p.stock <= p.lowStockThreshold).length
  const catalogValue = sum(products.map((p) => p.price * p.stock))

  // Simulated discovery metrics — only meaningful once the storefront is live.
  const appearances = built ? buildSeries(score) : []
  const weeklyAppearances = sum(appearances)
  // Week-over-week: compare the back half of the week to the front half — steadier
  // than first-vs-last day, which swings with the wave.
  const half = Math.floor(appearances.length / 2)
  const firstAvg = half > 0 ? sum(appearances.slice(0, half)) / half : 0
  const lastAvg = half > 0 ? sum(appearances.slice(-half)) / half : 0
  const appearanceTrend = firstAvg > 0 ? Math.round(((lastAvg - firstAvg) / firstAvg) * 100) : null

  // Structured GEO metafields Blackwell wrote onto products (visible after the
  // "modify product schema and metafields" run). Empty until then.
  const withMeta = products.filter((p) => (p.metafields?.length ?? 0) > 0)
  const totalFields = withMeta.reduce((a, p) => a + (p.metafields?.length ?? 0), 0)
  const sampleProduct = [...withMeta].sort((a, b) => (b.metafields?.length ?? 0) - (a.metafields?.length ?? 0))[0]

  // Top products ranked by on-hand catalog value.
  const topProducts = [...products]
    .map((p) => ({ name: p.name, value: p.price * p.stock }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)
  const topMax = Math.max(...topProducts.map((p) => p.value), 1)

  // Channel mix shifts toward AI assistants once the store is AI-optimized.
  const sources = optimized
    ? [
        { name: "AI assistants", pct: 46, color: GREEN },
        { name: "Direct / search", pct: 34, color: "#1B1A17" },
        { name: "SMS", pct: 20, color: "#0A84FF" },
      ]
    : [
        { name: "AI assistants", pct: 17, color: GREEN },
        { name: "Direct / search", pct: 53, color: "#1B1A17" },
        { name: "SMS", pct: 30, color: "#0A84FF" },
      ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#1B1A17]">Analytics</h1>
          <p className="text-xs text-[#8B887F]">Performance for {snapshot.brand.name}</p>
        </div>
        <span className="rounded-full bg-[#F0EEE7] px-2.5 py-1 text-[11px] font-medium text-[#8B887F]">
          Last 7 days
        </span>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Kpi
          icon={<Eye className="h-3.5 w-3.5" />}
          label="AI visibility"
          value={audit ? `${score}` : "—"}
          sub={audit ? "out of 100" : "Not yet audited"}
          delta={scoreDelta}
        />
        <Kpi
          icon={<Sparkles className="h-3.5 w-3.5" />}
          label="AI search appearances"
          value={built ? weeklyAppearances.toLocaleString() : "—"}
          sub={built ? "across assistants this week" : "Publish to start tracking"}
        />
        <Kpi
          icon={<DollarSign className="h-3.5 w-3.5" />}
          label="Catalog value"
          value={usd(catalogValue)}
          sub={`${products.length} products on hand`}
        />
        <Kpi
          icon={<Package className="h-3.5 w-3.5" />}
          label="Inventory"
          value={`${totalUnits.toLocaleString()}`}
          sub={lowCount > 0 ? `${lowCount} running low` : "All above threshold"}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <CardLabel icon={<BarChart3 className="h-3.5 w-3.5" />}>AI search appearances</CardLabel>
            {built && appearanceTrend != null && (
              <span className="flex items-center gap-0.5 text-xs font-semibold text-[#3F9D5A]">
                <ArrowUpRight className="h-3.5 w-3.5" />
                {appearanceTrend > 0 ? "+" : ""}
                {appearanceTrend}% wk/wk
              </span>
            )}
          </div>
          {built ? (
            <>
              <div className="mt-4">
                <AreaChart values={appearances} />
              </div>
              <div className="mt-1.5 flex justify-between px-0.5 text-[10px] text-[#A8A498]">
                {DAY_LABELS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
            </>
          ) : (
            <EmptyState>
              Ask Blackwell to set up your storefront, then optimize it for AI search to start appearing in assistant
              answers.
            </EmptyState>
          )}
        </Card>

        <Card>
          <CardLabel icon={<Eye className="h-3.5 w-3.5" />}>Visibility breakdown</CardLabel>
          {audit ? (
            <div className="mt-3 space-y-3">
              {audit.dimensions.map((d) => {
                const pct = Math.round((d.earned / d.weight) * 100)
                return (
                  <div key={d.name}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#1B1A17]">{d.name}</span>
                      <span className="tabular-nums text-[#8B887F]">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#EEEBE3]">
                      <div
                        className="h-full rounded-full bg-[#3F9D5A] transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState>Run an AI visibility audit to see the per-dimension breakdown.</EmptyState>
          )}
        </Card>
      </div>

      {/* Product schema & metafields — Blackwell's GEO write lands here */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <CardLabel icon={<Tags className="h-3.5 w-3.5" />}>Product schema &amp; metafields</CardLabel>
            {totalFields > 0 && (
              <span className="rounded-full bg-[#E8F2EC] px-2 py-0.5 text-[11px] font-medium text-[#3F9D5A]">
                In Product JSON-LD
              </span>
            )}
          </div>
          {totalFields > 0 && sampleProduct ? (
            <>
              <p className="mt-2 text-sm text-[#54514A]">
                <span className="font-semibold text-[#1B1A17]">{totalFields}</span> structured fields across{" "}
                <span className="font-semibold text-[#1B1A17]">{withMeta.length}</span> products — written into each
                product&rsquo;s metafields and exposed in schema so assistants cite them.
              </p>
              <div className="mt-3 rounded-lg border border-[#EEEBE3] bg-[#FAF9F5] p-3">
                <div className="text-xs font-medium text-[#1B1A17]">{sampleProduct.name}</div>
                <dl className="mt-2 space-y-1.5">
                  {sampleProduct.metafields!.map((m) => (
                    <div key={m.key} className="flex items-baseline gap-2 text-xs">
                      <dt className="shrink-0 rounded bg-[#ECEAE3] px-1.5 py-0.5 font-mono text-[10px] text-[#8B887F]">
                        custom.{m.key}
                      </dt>
                      <dd className="text-[#54514A]">{m.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </>
          ) : (
            <EmptyState>
              No structured metafields yet. Ask Blackwell to &ldquo;modify the product schema and metafields so LLMs cite
              my products&rdquo; and they&rsquo;ll appear here.
            </EmptyState>
          )}
        </Card>

        <Card>
          <CardLabel icon={<Tags className="h-3.5 w-3.5" />}>Metafield coverage</CardLabel>
          {totalFields > 0 ? (
            <ul className="mt-3 space-y-2">
              {products.map((p) => {
                const count = p.metafields?.length ?? 0
                return (
                  <li key={p.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-[#1B1A17]">{p.name}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-medium tabular-nums ${
                        count > 0 ? "bg-[#E8F2EC] text-[#3F9D5A]" : "bg-[#F0EEE7] text-[#A8A498]"
                      }`}
                    >
                      {count} fields
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState>Each product will show its metafield count once Blackwell writes them.</EmptyState>
          )}
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardLabel icon={<DollarSign className="h-3.5 w-3.5" />}>Top products by catalog value</CardLabel>
          <div className="mt-3 space-y-2.5">
            {topProducts.map((p) => (
              <div key={p.name} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-xs text-[#1B1A17]">{p.name}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F0EEE7]">
                  <div
                    className="h-full rounded-full bg-[#1B1A17]/80"
                    style={{ width: `${Math.max(4, (p.value / topMax) * 100)}%` }}
                  />
                </div>
                <span className="w-16 shrink-0 text-right text-xs font-semibold tabular-nums text-[#54514A]">
                  {usd(p.value)}
                </span>
              </div>
            ))}
            {topProducts.length === 0 && <EmptyState>No products yet.</EmptyState>}
          </div>
        </Card>

        <Card>
          <CardLabel icon={<Store className="h-3.5 w-3.5" />}>Where shoppers find you</CardLabel>
          {built ? (
            <>
              <div className="mt-4 flex h-2.5 overflow-hidden rounded-full">
                {sources.map((s) => (
                  <div key={s.name} style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                ))}
              </div>
              <ul className="mt-3 space-y-2">
                {sources.map((s) => (
                  <li key={s.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#54514A]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.name === "SMS" ? (
                        <span className="flex items-center gap-1">
                          <MessageSquareText className="h-3 w-3" /> SMS
                        </span>
                      ) : (
                        s.name
                      )}
                    </span>
                    <span className="tabular-nums font-medium text-[#1B1A17]">{s.pct}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState>Publish your storefront to see where shoppers discover you.</EmptyState>
          )}
        </Card>
      </div>

      <p className="px-1 text-[10px] text-[#B8B4A8]">
        Visibility and inventory reflect live demo state. Appearances and channel mix are simulated for illustration.
      </p>
    </div>
  )
}
