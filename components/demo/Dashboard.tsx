"use client"

import { useCallback, useEffect, useState } from "react"
import { Coffee, Package, RotateCcw, Store } from "lucide-react"
import type { StateSnapshot } from "./lib/types"
import { ChatPanel, type ChatBubble } from "./ChatPanel"
import { SmsPanel } from "./SmsPanel"
import { StorePreview } from "./StorePreview"
import { AuditWidget } from "./AuditWidget"
import { EnrichmentWidget } from "./EnrichmentWidget"
import { StorefrontCard } from "./StorefrontCard"

const WELCOME: ChatBubble = {
  id: "welcome",
  role: "assistant",
  content:
    "You don't have a storefront yet. Want me to set one up? Send a few product photos and I'll build it from those, or just tell me to set it up.",
}

let idCounter = 0
const nextId = () => `m${++idCounter}`

type View = "sms" | "storefront" | "dashboard"

const VIEW_ORDER: View[] = ["sms", "storefront", "dashboard"]
const VIEW_LABELS: Record<View, string> = {
  sms: "SMS",
  storefront: "Storefront",
  dashboard: "Dashboard",
}

function Segmented({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div className="inline-flex items-center rounded-lg bg-[#ECEAE3] p-0.5">
      {VIEW_ORDER.map((v) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`rounded-md px-4 py-1.5 text-sm font-medium transition-all ${
            view === v ? "bg-white text-[#1B1A17] shadow-sm" : "text-[#8B887F] hover:text-[#1B1A17]"
          }`}
        >
          {VIEW_LABELS[v]}
        </button>
      ))}
    </div>
  )
}

// ── Minimalist analytics pieces for the Dashboard tab ─────────────────────────

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="min-w-[150px] flex-1 rounded-xl border border-[#EBE9E2] bg-white p-4">
      <div className="text-[11px] font-medium uppercase tracking-wide text-[#8B887F]">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-[#1B1A17]">{value}</div>
      <div className="mt-0.5 text-[11px] text-[#A8A498]">{sub}</div>
    </div>
  )
}

/**
 * General product info: the catalog with price and stock, plus the structured
 * metadata once the agent has written it. This is the dashboard's blank state.
 * Everything else (storefront status, the audit scorecard, the AI-visibility and
 * metafield stats) appears only after the owner asks for it.
 */
function ProductsCard({ snapshot }: { snapshot: StateSnapshot | null }) {
  const products = snapshot?.products ?? []
  const optimized = snapshot?.storefront.optimized ?? false
  return (
    <section className="rounded-xl border border-[#EBE9E2] bg-white p-5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B887F]">
        <Package className="h-3.5 w-3.5" />
        Products
      </div>
      <ul className="mt-2 divide-y divide-[#F4F3EF]">
        {products.map((p) => {
          const low = p.stock <= p.lowStockThreshold
          const fields = p.metafields?.length ?? 0
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-sm text-[#1B1A17]">{p.name}</div>
                {optimized && fields > 0 && (
                  <div className="mt-0.5 text-[11px] text-[#3F9D5A]">{fields} structured fields in schema</div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-[#8B887F]">${p.price.toFixed(2)}</span>
                {low && (
                  <span className="rounded-full bg-[#EFE7D6] px-1.5 py-0.5 text-[10px] font-medium text-[#7C6536]">Low</span>
                )}
                <span className={`w-8 text-right text-sm font-semibold tabular-nums ${low ? "text-[#7C6536]" : "text-[#1B1A17]"}`}>
                  {p.stock}
                </span>
              </div>
            </li>
          )
        })}
        {products.length === 0 && <li className="py-3 text-xs text-[#A8A498]">Loading products…</li>}
      </ul>
    </section>
  )
}

export function Dashboard() {
  const [snapshot, setSnapshot] = useState<StateSnapshot | null>(null)
  const [messages, setMessages] = useState<ChatBubble[]>([WELCOME])
  const [busy, setBusy] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [view, setView] = useState<View>("sms")

  const loadState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" })
    const data = (await res.json()) as { snapshot: StateSnapshot }
    setSnapshot(data.snapshot)
  }, [])

  useEffect(() => {
    loadState()
  }, [loadState])

  const send = useCallback(
    async (text: string, images?: string[]) => {
      const trimmed = text.trim()
      if ((!trimmed && !(images && images.length)) || busy) return

      const userMsg: ChatBubble = { id: nextId(), role: "user", content: trimmed, images }
      const history = [...messages, userMsg].filter((m) => m.id !== "welcome")
      setMessages((m) => [...m, userMsg])
      setBusy(true)

      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            messages: history.map(({ role, content }) => ({ role, content })),
            images: images?.length ?? 0,
          }),
        })
        const data = (await res.json()) as { text?: string; snapshot?: StateSnapshot; error?: string }
        const reply = data.text ?? data.error ?? "Couldn't complete that. Try that again."
        setMessages((m) => [...m, { id: nextId(), role: "assistant", content: reply, animate: true }])
        if (data.snapshot) setSnapshot(data.snapshot)
      } catch {
        setMessages((m) => [
          ...m,
          { id: nextId(), role: "assistant", content: "Network glitched. Try that again.", animate: true },
        ])
      } finally {
        setBusy(false)
      }
    },
    [busy, messages],
  )

  const reset = useCallback(async () => {
    setResetting(true)
    try {
      const res = await fetch("/api/reset", { method: "POST" })
      const data = (await res.json()) as { snapshot: StateSnapshot }
      setSnapshot(data.snapshot)
      setMessages([WELCOME])
    } finally {
      setResetting(false)
    }
  }, [])

  const products = snapshot?.products ?? []
  const built = snapshot?.storefront.built ?? false
  const optimized = snapshot?.storefront.optimized ?? false
  const audit = snapshot?.audit
  const totalUnits = products.reduce((a, p) => a + p.stock, 0)
  const totalFields = products.reduce((a, p) => a + (p.metafields?.length ?? 0), 0)

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1B1A17]">
      {/* Top bar */}
      <header className="border-b border-[#EBE9E2]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B1A17]">
              <Store className="h-[18px] w-[18px] text-white" strokeWidth={2} />
            </div>
            <div className="leading-tight">
              <div className="text-base font-semibold tracking-tight">Blackwell</div>
              <div className="text-xs text-[#8B887F]">AI store manager</div>
            </div>
          </div>

          <Segmented view={view} onChange={setView} />

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-sm text-[#54514A] lg:flex">
              <Coffee className="h-4 w-4 text-[#8B887F]" />
              {snapshot?.brand.name ?? "—"}
            </span>
            <button
              onClick={reset}
              disabled={resetting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3 py-1.5 text-xs font-medium text-[#54514A] transition-colors hover:bg-[#F4F3EF] disabled:opacity-50"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      {view === "sms" ? (
        <main className="mx-auto max-w-6xl px-6 py-5 lg:px-8">
          <SmsPanel messages={messages} busy={busy} onSend={send} />
        </main>
      ) : view === "storefront" ? (
        <main className="mx-auto max-w-5xl px-6 py-5 lg:px-8">
          <StorePreview snapshot={snapshot} />
        </main>
      ) : (
        <main className="mx-auto max-w-6xl px-6 py-5 lg:px-8">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
            {/* Chat — the detailed thread, mirroring the SMS conversation */}
            <div className="lg:col-span-2 lg:sticky lg:top-5 lg:self-start">
              <ChatPanel messages={messages} busy={busy} onSend={send} />
            </div>

            {/* The dashboard surfaces only what the owner has asked for. Blank
                state is general product info; the AI-visibility stats, audit
                scorecard, and storefront status appear as those steps run. */}
            <div className="space-y-5 lg:col-span-3">
              {!built ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2DED4] bg-white px-6 py-20 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1EFE8]">
                    <Store className="h-5 w-5 text-[#8B887F]" />
                  </div>
                  <h3 className="text-base font-semibold text-[#1B1A17]">No store yet</h3>
                  <p className="mt-1.5 max-w-xs text-sm text-[#8B887F]">
                    Head to the <span className="font-medium text-[#1B1A17]">SMS</span> tab and ask your manager to set
                    it up. Attach product photos or just say the word.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-3">
                    <Stat label="Products" value={`${products.length}`} sub="in catalog" />
                    <Stat label="Inventory" value={totalUnits.toLocaleString()} sub="units in stock" />
                    {audit && <Stat label="AI visibility" value={audit.grade} sub={`${audit.score} / 100`} />}
                    {optimized && <Stat label="Metafields" value={`${totalFields}`} sub="structured fields" />}
                  </div>

                  {(audit || optimized) && (
                    <div className="grid gap-5 sm:grid-cols-2">
                      {audit && <AuditWidget snapshot={snapshot} />}
                      {optimized && <EnrichmentWidget snapshot={snapshot} />}
                    </div>
                  )}
                  <StorefrontCard snapshot={snapshot} />
                  <ProductsCard snapshot={snapshot} />
                </>
              )}
            </div>
          </div>
        </main>
      )}
    </div>
  )
}
