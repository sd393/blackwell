import { makeSeed } from "./seed"
import type { StateSnapshot, StoreState } from "./types"

// The store state is a single in-memory module — the source of truth for both
// the tools and the dashboard. We pin it to globalThis so it survives Next's
// dev hot-reload and is shared across every route handler / RSC render in the
// same Node process (each route would otherwise get its own module instance).
const STORE_KEY = "__blackwell_store__" as const

type GlobalWithStore = typeof globalThis & {
  [STORE_KEY]?: StoreState
}

const g = globalThis as GlobalWithStore

export function getState(): StoreState {
  if (!g[STORE_KEY]) {
    g[STORE_KEY] = makeSeed()
  }
  return g[STORE_KEY]!
}

/** Restore the seed without a server restart (the Reset demo button). */
export function resetState(): StoreState {
  g[STORE_KEY] = makeSeed()
  return g[STORE_KEY]!
}

// Display URL is cosmetic; storeHref is the real local route the dashboard opens.
export function snapshot(): StateSnapshot {
  const s = getState()
  return {
    brand: s.brand,
    products: s.products,
    storefront: {
      built: s.storefront.built,
      optimized: s.storefront.optimized,
      url: s.brand.url,
      storeHref: "/store",
    },
    audit: s.lastAudit,
    previousScore: s.preOptimizeAudit?.score,
  }
}
