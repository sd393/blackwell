import { availability, effectiveDescription, productImage, storefrontJsonLd } from "./lib/storefront"
import type { Product, StoreState } from "./lib/types"

// A real, viewable storefront rendered from brand + products in state. Semantic
// HTML throughout (proper headings, <article> per product, real alt text). When
// the store has been optimized, JSON-LD is injected and copy/alt are enriched —
// all verifiable via view-source.

function altFor(p: Product, optimized: boolean): string {
  return optimized
    ? `A bag of ${p.name} coffee from Wren Coffee Co. — ${effectiveDescription(p).split(".")[0].toLowerCase()}.`
    : p.name
}

function ProductImage({ p, optimized }: { p: Product; optimized: boolean }) {
  // Real coffee photography from /public/coffee. The alt text carries the real,
  // inspectable image description the audit rewards (richer once optimized).
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={productImage(p)}
      alt={altFor(p, optimized)}
      loading="lazy"
      className="aspect-[4/3] w-full rounded-lg object-cover"
    />
  )
}

export function Storefront({ state }: { state: StoreState }) {
  const { brand, products, storefront } = state
  const optimized = storefront.optimized

  if (!storefront.built) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center text-stone-600">
        <h1 className="text-xl font-semibold text-stone-900">No storefront yet</h1>
        <p className="mt-2 text-sm">
          This store hasn&rsquo;t been published. In the Blackwell demo, ask it to{" "}
          <em>&ldquo;set up my store&rdquo;</em> and refresh this page.
        </p>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Structured data — only present after optimize_geo (verifiable in view-source). */}
      {optimized &&
        storefrontJsonLd(state).map((block, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
          />
        ))}

      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <span className="text-lg font-bold tracking-tight">{brand.name}</span>
          <span className="text-sm text-stone-500">{brand.url}</span>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 py-16 text-center">
        <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">{brand.tagline}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-stone-600">{brand.description}</p>
      </section>

      {/* Product grid */}
      <section className="mx-auto max-w-5xl px-6 pb-24">
        <h2 className="mb-8 text-sm font-semibold uppercase tracking-wider text-stone-500">Shop coffee</h2>
        <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <article key={p.id} id={p.id} className="flex flex-col">
              <ProductImage p={p} optimized={optimized} />
              <div className="mt-4 flex items-baseline justify-between gap-3">
                <h3 className="text-base font-semibold">{p.name}</h3>
                <span className="text-base font-medium text-stone-900">${p.price.toFixed(2)}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{effectiveDescription(p)}</p>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span
                  className={
                    availability(p) === "InStock"
                      ? "inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700"
                      : "inline-flex items-center rounded-full bg-stone-200 px-2 py-0.5 font-medium text-stone-600"
                  }
                >
                  {availability(p) === "InStock" ? "In stock" : "Out of stock"}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-8 text-sm text-stone-500">
          © {brand.name}. {brand.tagline}
        </div>
      </footer>
    </div>
  )
}
