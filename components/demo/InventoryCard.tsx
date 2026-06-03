"use client"

import { Package } from "lucide-react"
import type { StateSnapshot } from "./lib/types"

export function InventoryCard({ snapshot }: { snapshot: StateSnapshot | null }) {
  const products = snapshot?.products ?? []

  return (
    <section className="rounded-xl border border-[#EBE9E2] bg-white p-5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B887F]">
        <Package className="h-3.5 w-3.5" />
        Inventory
      </div>

      <ul className="mt-2.5 space-y-0.5">
        {products.map((p) => {
          const low = p.stock <= p.lowStockThreshold
          return (
            <li key={p.id} className="flex items-center justify-between py-1.5">
              <span className="flex items-center gap-2">
                <span className="text-sm text-[#1B1A17]">{p.name}</span>
                {low && (
                  <span className="rounded-full bg-[#EFE7D6] px-1.5 py-0.5 text-[10px] font-medium text-[#7C6536]">Low</span>
                )}
              </span>
              <span className={`text-sm font-semibold tabular-nums ${low ? "text-[#7C6536]" : "text-[#1B1A17]"}`}>
                {p.stock}
              </span>
            </li>
          )
        })}
        {products.length === 0 && <li className="py-3 text-xs text-[#A8A498]">Loading inventory…</li>}
      </ul>
    </section>
  )
}
