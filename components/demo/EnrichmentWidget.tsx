"use client"

import { ArrowRight, Tags } from "lucide-react"
import { productImage } from "./lib/storefront"
import type { StateSnapshot } from "./lib/types"

// Shows the product-data enrichment: one product's thin "before" line next to the
// structured "after" (rich copy + metafields), plus a catalog-wide tally. Renders
// only once products carry metafields (i.e. after the enrich step).
export function EnrichmentWidget({ snapshot }: { snapshot: StateSnapshot | null }) {
  const products = snapshot?.products ?? []
  const totalFields = products.reduce((a, p) => a + (p.metafields?.length ?? 0), 0)
  if (totalFields === 0) return null

  // Feature the richest product.
  const featured = [...products].sort((a, b) => (b.metafields?.length ?? 0) - (a.metafields?.length ?? 0))[0]
  const enriched = products.filter((p) => (p.metafields?.length ?? 0) > 0).length

  return (
    <section className="rounded-xl border border-[#EBE9E2] bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B887F]">
          <Tags className="h-3.5 w-3.5" />
          Product enrichment
        </div>
        <span className="rounded-full bg-[#E8F2EC] px-2 py-0.5 text-[10px] font-medium text-[#3F9D5A]">
          {totalFields} fields · {enriched} products
        </span>
      </div>

      {featured && (
        <>
          <div className="mt-3 flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={productImage(featured)} alt={featured.name} className="h-9 w-9 shrink-0 rounded-lg border border-[#EEEBE3] object-cover" />
            <div className="text-sm font-semibold text-[#1B1A17]">{featured.name}</div>
          </div>

          <div className="mt-3 flex items-stretch gap-2 text-xs">
            <div className="flex-1 rounded-lg border border-[#EEEBE3] bg-[#FAF9F5] p-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wide text-[#A8A498]">Before</div>
              <p className="mt-1 leading-snug text-[#8B887F]">{featured.description}</p>
            </div>
            <ArrowRight className="mt-6 h-4 w-4 shrink-0 self-start text-[#C7C3B8]" />
            <div className="flex-1 rounded-lg border border-[#3F9D5A]/25 bg-white p-2.5 ring-1 ring-[#3F9D5A]/10">
              <div className="text-[10px] font-medium uppercase tracking-wide text-[#3F9D5A]">After</div>
              <dl className="mt-1 space-y-1">
                {(featured.metafields ?? []).slice(0, 4).map((m) => (
                  <div key={m.key} className="flex items-baseline gap-1.5">
                    <dt className="shrink-0 rounded bg-[#ECEAE3] px-1 py-0.5 font-mono text-[9px] text-[#8B887F]">{m.key}</dt>
                    <dd className="truncate text-[11px] text-[#54514A]">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] leading-snug text-[#8B887F]">
            Rewrote thin one-liners into entity-dense copy and wrote structured metafields into every product&rsquo;s schema, the facts assistants cite.
          </p>
        </>
      )}
    </section>
  )
}
