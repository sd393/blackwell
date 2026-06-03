import { getState } from "./state"
import type { Product, StoreState } from "./types"

// The storefront is rendered for real at /store from the brand + products in
// state. build_storefront just flips it live; the actual HTML is produced by
// components/demo/Storefront.tsx reading the same state.

export function buildStorefront() {
  const s = getState()
  s.storefront.built = true
  return {
    built: true,
    url: s.brand.url,
    productCount: s.products.length,
  }
}

/** The description shown on the storefront — enriched if optimize has run. */
export function effectiveDescription(p: Product): string {
  return p.enrichedDescription ?? p.description
}

/** Local product photo served from /public/coffee (real coffee imagery). */
export function productImage(p: Product): string {
  return `/coffee/${p.id}.jpg`
}

export function availability(p: Product): "InStock" | "OutOfStock" {
  return p.stock > 0 ? "InStock" : "OutOfStock"
}

// --- JSON-LD builders (only injected on /store after optimize_geo) ---

export function organizationJsonLd(s: StoreState) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: s.brand.name,
    description: s.brand.description,
    slogan: s.brand.tagline,
    url: `https://${s.brand.url}`,
  }
}

export function productJsonLd(s: StoreState, p: Product) {
  const base = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: effectiveDescription(p),
    brand: { "@type": "Brand", name: s.brand.name },
    offers: {
      "@type": "Offer",
      price: p.price.toFixed(2),
      priceCurrency: "USD",
      availability: `https://schema.org/${availability(p)}`,
    },
  }
  // Metafields (origin, roast, tasting notes…) ride into the schema as
  // additionalProperty so assistants can cite specific, structured attributes.
  if (p.metafields && p.metafields.length > 0) {
    return {
      ...base,
      additionalProperty: p.metafields.map((m) => ({
        "@type": "PropertyValue",
        name: m.label,
        value: m.value,
      })),
    }
  }
  return base
}

/** All JSON-LD blocks for the storefront, as objects (the page stringifies). */
export function storefrontJsonLd(s: StoreState) {
  return [organizationJsonLd(s), ...s.products.map((p) => productJsonLd(s, p))]
}
