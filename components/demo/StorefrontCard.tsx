"use client"

import { ExternalLink, LayoutGrid } from "lucide-react"
import type { StateSnapshot } from "./lib/types"

export function StorefrontCard({ snapshot }: { snapshot: StateSnapshot | null }) {
  const built = snapshot?.storefront.built ?? false
  const optimized = snapshot?.storefront.optimized ?? false
  const url = snapshot?.storefront.url ?? "—"

  return (
    <section className="rounded-xl border border-[#EBE9E2] bg-white p-5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B887F]">
        <LayoutGrid className="h-3.5 w-3.5" />
        Storefront
      </div>

      <div className="mt-2.5 flex items-center justify-between">
        <span className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${built ? "bg-[#3F9D5A]" : "bg-[#C7C3B8]"}`} />
          <span className="text-base font-semibold text-[#1B1A17]">{built ? "Live" : "Idle"}</span>
        </span>
        {built ? (
          <a
            href="/store"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-sm text-[#8B887F] transition-colors hover:text-[#1B1A17]"
          >
            {url}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : (
          <span className="text-sm text-[#A8A498]">{url}</span>
        )}
      </div>

      <p className="mt-2 text-xs text-[#8B887F]">
        {optimized ? "schema · llms.txt · sitemap ready" : built ? "Published — not yet AI-optimized" : "Not published yet"}
      </p>
    </section>
  )
}
