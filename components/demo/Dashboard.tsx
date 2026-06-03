"use client"

import { useCallback, useEffect, useState } from "react"
import { Coffee, RotateCcw, Store } from "lucide-react"
import type { StateSnapshot } from "./lib/types"
import { ChatPanel, type ChatBubble } from "./ChatPanel"
import { VisibilityCard } from "./VisibilityCard"
import { StorefrontCard } from "./StorefrontCard"
import { InventoryCard } from "./InventoryCard"
import { StorePreview } from "./StorePreview"
import { SmsPanel } from "./SmsPanel"
import { AnalyticsDashboard } from "./AnalyticsDashboard"
import { PlatformSwitcher } from "@/components/PlatformSwitcher"

const WELCOME: ChatBubble = {
  id: "welcome",
  role: "assistant",
  content:
    "Hey — I'm Blackwell, your store manager. Try: “Set up my store for Wren Coffee Co.”, “Modify the product schema and metafields so LLMs cite my products more reliably”, or “We restocked dark roast — 100 units.”",
}

let idCounter = 0
const nextId = () => `m${++idCounter}`

type View = "sms" | "storefront" | "analytics" | "chat"

const VIEW_ORDER: View[] = ["sms", "storefront", "analytics", "chat"]
const VIEW_LABELS: Record<View, string> = {
  sms: "SMS",
  storefront: "Storefront",
  analytics: "Analytics",
  chat: "Chat",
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

export function Dashboard() {
  const [snapshot, setSnapshot] = useState<StateSnapshot | null>(null)
  const [messages, setMessages] = useState<ChatBubble[]>([WELCOME])
  const [busy, setBusy] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [view, setView] = useState<View>("chat")

  const loadState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" })
    const data = (await res.json()) as { snapshot: StateSnapshot }
    setSnapshot(data.snapshot)
  }, [])

  useEffect(() => {
    loadState()
  }, [loadState])

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || busy) return

      const userMsg: ChatBubble = { id: nextId(), role: "user", content: trimmed }
      const history = [...messages, userMsg].filter((m) => m.id !== "welcome")
      setMessages((m) => [...m, userMsg])
      setBusy(true)

      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
        })
        const data = (await res.json()) as { text?: string; snapshot?: StateSnapshot; error?: string }
        const reply = data.text ?? data.error ?? "Sorry — I couldn't complete that. Try again."
        setMessages((m) => [...m, { id: nextId(), role: "assistant", content: reply, animate: true }])
        if (data.snapshot) setSnapshot(data.snapshot)
      } catch {
        setMessages((m) => [
          ...m,
          { id: nextId(), role: "assistant", content: "Network hiccup — give that another try.", animate: true },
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
            <PlatformSwitcher current="blackwell" variant="light" />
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
      {view === "chat" ? (
        <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-6 py-5 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-3">
            <ChatPanel messages={messages} busy={busy} onSend={send} />
          </div>
          <div className="flex flex-col gap-5 lg:col-span-2">
            <VisibilityCard snapshot={snapshot} />
            <StorefrontCard snapshot={snapshot} />
            <InventoryCard snapshot={snapshot} />
          </div>
        </main>
      ) : view === "sms" ? (
        <main className="mx-auto max-w-6xl px-6 py-5 lg:px-8">
          <SmsPanel messages={messages} busy={busy} onSend={send} />
        </main>
      ) : view === "analytics" ? (
        <main className="mx-auto max-w-6xl px-6 py-5 lg:px-8">
          <AnalyticsDashboard snapshot={snapshot} />
        </main>
      ) : (
        <main className="mx-auto max-w-5xl px-6 py-5 lg:px-8">
          <StorePreview snapshot={snapshot} />
        </main>
      )}
    </div>
  )
}
