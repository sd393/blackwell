"use client"

import { useState } from "react"
import { ArrowRight, Check, ListTodo, Sparkles, TrendingUp } from "lucide-react"
import { SidekickAvatar } from "./ShopifyBrand"

// All numbers here are illustrative — this is a believable, already-set-up store,
// not a real data source. The only interactive part of the whole admin is asking
// Sidekick (the box below) and the Tasks card, which fills when Sidekick hands
// the merchant their GEO to-do list.

const METRICS = [
  { label: "Total sales", value: "$1,284.00", delta: "+12%" },
  { label: "Orders", value: "23", delta: "+8%" },
  { label: "Sessions", value: "612", delta: "+5%" },
  { label: "Conversion rate", value: "3.8%", delta: "+0.4pt" },
]

const RECENT_ORDERS = [
  { id: "#1042", customer: "Maya Chen", item: "Ethiopia Yirgacheffe", total: "$22.00", status: "Paid" },
  { id: "#1041", customer: "Dev Patel", item: "Dark Roast ×2", total: "$36.00", status: "Paid" },
  { id: "#1040", customer: "Sofia Rossi", item: "House Blend", total: "$16.00", status: "Unfulfilled" },
  { id: "#1039", customer: "Liam O'Brien", item: "Colombia Huila", total: "$20.00", status: "Paid" },
]

function MetricTile({ label, value, delta }: { label: string; value: string; delta: string }) {
  return (
    <div className="rounded-xl border border-[#E3E3E3] bg-white p-4">
      <div className="text-[13px] text-[#616161]">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight text-[#1A1A1A]">{value}</div>
      <div className="mt-1 flex items-center gap-1 text-xs font-medium text-[#008060]">
        <TrendingUp className="h-3.5 w-3.5" />
        {delta}
      </div>
    </div>
  )
}

export function HomeDashboard({
  onAsk,
  onOpenSidekick,
  tasks,
}: {
  onAsk: (text: string) => void
  onOpenSidekick: () => void
  tasks: string[]
}) {
  const [ask, setAsk] = useState("")

  const submitAsk = () => {
    const t = ask.trim()
    if (!t) return
    onAsk(t)
    setAsk("")
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-xl font-semibold tracking-tight text-[#1A1A1A]">Good evening, Wren Coffee</h1>

      {/* Ask Sidekick */}
      <div className="rounded-xl border border-[#E3E3E3] bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="flex items-center gap-2.5">
          <SidekickAvatar className="h-8 w-8" />
          <input
            value={ask}
            onChange={(e) => setAsk(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                submitAsk()
              }
            }}
            onFocus={onOpenSidekick}
            placeholder="Ask Sidekick anything…"
            className="flex-1 bg-transparent text-[14px] text-[#1A1A1A] placeholder:text-[#8A8A8A] focus:outline-none"
          />
          <button
            onClick={submitAsk}
            aria-label="Ask Sidekick"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1A1A1A] text-white transition-opacity hover:opacity-90"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {METRICS.map((m) => (
          <MetricTile key={m.label} {...m} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Recent orders */}
        <div className="rounded-xl border border-[#E3E3E3] bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E3E3E3] px-4 py-3">
            <h2 className="text-sm font-semibold text-[#1A1A1A]">Recent orders</h2>
            <button className="text-xs font-medium text-[#005BD3] hover:underline">View all</button>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[#8A8A8A]">
                <th className="px-4 py-2 font-medium">Order</th>
                <th className="px-4 py-2 font-medium">Customer</th>
                <th className="hidden px-4 py-2 font-medium sm:table-cell">Item</th>
                <th className="px-4 py-2 font-medium">Total</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {RECENT_ORDERS.map((o) => (
                <tr key={o.id} className="border-t border-[#F1F2F4]">
                  <td className="px-4 py-2.5 font-medium text-[#005BD3]">{o.id}</td>
                  <td className="px-4 py-2.5 text-[#1A1A1A]">{o.customer}</td>
                  <td className="hidden px-4 py-2.5 text-[#616161] sm:table-cell">{o.item}</td>
                  <td className="px-4 py-2.5 tabular-nums text-[#1A1A1A]">{o.total}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        o.status === "Paid"
                          ? "bg-[#E3F1DF] text-[#0C5132]"
                          : "bg-[#FFF1E3] text-[#8A5300]"
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right column: Tasks + product */}
        <div className="space-y-5">
          <TasksCard tasks={tasks} onOpenSidekick={onOpenSidekick} />

          <div className="rounded-xl border border-[#E3E3E3] bg-white p-4">
            <h2 className="text-sm font-semibold text-[#1A1A1A]">Top product</h2>
            <div className="mt-3 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/coffee/dark-roast.jpg"
                alt="Dark Roast"
                className="h-14 w-14 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[#1A1A1A]">Dark Roast</div>
                <div className="text-xs text-[#616161]">124 in stock · $18.00</div>
                <div className="mt-0.5 text-xs font-medium text-[#008060]">9 sold today</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function TasksCard({ tasks, onOpenSidekick }: { tasks: string[]; onOpenSidekick: () => void }) {
  return (
    <div className="rounded-xl border border-[#E3E3E3] bg-white">
      <div className="flex items-center justify-between border-b border-[#E3E3E3] px-4 py-3">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#1A1A1A]">
          <ListTodo className="h-4 w-4 text-[#616161]" />
          Tasks
        </h2>
        {tasks.length > 0 && (
          <span className="rounded-full bg-[#FFF1E3] px-2 py-0.5 text-[11px] font-medium text-[#8A5300]">
            {tasks.length} open
          </span>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-1 px-4 py-6 text-center">
          <Check className="h-5 w-5 text-[#008060]" />
          <p className="text-[13px] text-[#616161]">You&rsquo;re all caught up.</p>
          <button onClick={onOpenSidekick} className="mt-1 text-xs font-medium text-[#005BD3] hover:underline">
            Ask Sidekick for a GEO audit
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[#F1F2F4]">
          {tasks.map((t, i) => (
            <li key={i} className="flex items-start gap-2.5 px-4 py-2.5">
              <span className="mt-0.5 h-[15px] w-[15px] shrink-0 rounded-[4px] border-[1.5px] border-[#B5B5B5]" />
              <span className="text-[13px] leading-snug text-[#1A1A1A]">{t}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
