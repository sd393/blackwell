"use client"

import { ExternalLink, Lock } from "lucide-react"
import { productImage } from "./lib/storefront"
import type { Product, StateSnapshot } from "./lib/types"

// A live preview of the actual storefront, rendered from the same state the
// agent mutates. Empty until "set up my store" runs; products (and their
// enriched copy after optimize) appear as the agent does the work.

function effective(p: Product): string {
  return p.enrichedDescription ?? p.description
}

function ProductCard({ p, optimized }: { p: Product; optimized: boolean }) {
  const inStock = p.stock > 0
  return (
    <article className="flex flex-col">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={productImage(p)}
        alt={`${p.name} coffee from Wren Coffee Co.`}
        loading="lazy"
        className="aspect-[4/3] w-full rounded-xl object-cover"
      />
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-[#1B1A17]">{p.name}</h3>
        <span className="text-sm font-medium text-[#1B1A17]">${p.price.toFixed(2)}</span>
      </div>
      <p className={`mt-1.5 text-xs leading-relaxed text-[#8B887F] transition-all duration-500 ${optimized ? "line-clamp-4" : "line-clamp-2"}`}>
        {effective(p)}
      </p>
      <span
        className={
          inStock
            ? "mt-2.5 inline-flex w-fit items-center rounded-full bg-[#E6F0E9] px-2 py-0.5 text-[10px] font-medium text-[#2F7D46]"
            : "mt-2.5 inline-flex w-fit items-center rounded-full bg-[#EDEBE4] px-2 py-0.5 text-[10px] font-medium text-[#8B887F]"
        }
      >
        {inStock ? "In stock" : "Out of stock"}
      </span>
    </article>
  )
}

export function StorePreview({ snapshot }: { snapshot: StateSnapshot | null }) {
  const built = snapshot?.storefront.built ?? false
  const optimized = snapshot?.storefront.optimized ?? false
  const brand = snapshot?.brand
  const products = snapshot?.products ?? []

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E7E4DC] bg-white">
      {/* Faux browser chrome — signals "this is your real, live store". */}
      <div className="flex items-center gap-2 border-b border-[#EEEBE3] bg-[#F6F4EF] px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#E2DED4]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E2DED4]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E2DED4]" />
        </div>
        <div className="ml-2 flex flex-1 items-center gap-1.5 truncate rounded-md bg-white px-3 py-1 text-xs text-[#8B887F] ring-1 ring-[#EEEBE3]">
          <Lock className="h-3 w-3" />
          {brand?.url ?? "wrencoffee.com"}/store
        </div>
        {built && (
          <a
            href="/store"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[#8B887F] transition-colors hover:text-[#1B1A17]"
          >
            Open <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Store body */}
      <div className="max-h-[calc(100vh-15rem)] overflow-y-auto">
        {!built ? (
          <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1EFE8] text-2xl">🏪</div>
            <h3 className="text-base font-semibold text-[#1B1A17]">Your store isn&rsquo;t set up yet</h3>
            <p className="mt-1.5 max-w-xs text-sm text-[#8B887F]">
              Switch to the <span className="font-medium text-[#1B1A17]">Agent</span> tab and ask Blackwell to
              &ldquo;set up my store&rdquo; — it&rsquo;ll appear here.
            </p>
            {/* Ghost shelves so it reads as an empty store, not a blank page. */}
            <div className="mt-10 grid w-full max-w-2xl grid-cols-3 gap-5 opacity-50">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="aspect-[4/3] rounded-xl border border-dashed border-[#E2DED4] bg-[#FAF9F5]" />
                  <div className="h-2.5 w-2/3 rounded bg-[#EFEDE5]" />
                  <div className="h-2.5 w-1/3 rounded bg-[#EFEDE5]" />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="px-6 py-8 sm:px-8">
            <header className="text-center">
              <h1 className="text-2xl font-bold tracking-tight text-[#1B1A17] sm:text-3xl">{brand?.tagline}</h1>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[#8B887F]">{brand?.description}</p>
              {optimized && (
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#E6F0E9] px-2.5 py-0.5 text-[11px] font-medium text-[#2F7D46]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3F9D5A]" />
                  GEO-optimized · schema + llms.txt live
                </span>
              )}
            </header>
            <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
              {products.map((p) => (
                <ProductCard key={p.id} p={p} optimized={optimized} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
