import type { StoreState } from "./types"

// Wren Coffee Co. — the single seeded tenant (prompt §12).
// Descriptions are deliberately THIN pre-optimization so optimize_geo has
// something real to enrich. The espresso blend starts low on purpose so
// "anything running low?" has something to flag.
export function makeSeed(): StoreState {
  return {
    brand: {
      name: "Wren Coffee Co.",
      tagline: "Small-batch, single-origin coffee, roasted to order.",
      url: "wrencoffee.com",
      description: "An independent roaster shipping fresh, traceable coffee.",
    },
    products: [
      { id: "dark-roast", name: "Dark Roast", price: 18, stock: 124, lowStockThreshold: 20, description: "A bold dark roast." },
      { id: "house-blend", name: "House Blend", price: 16, stock: 56, lowStockThreshold: 20, description: "Our everyday blend." },
      { id: "espresso", name: "Espresso Blend", price: 17, stock: 8, lowStockThreshold: 20, description: "Blend for espresso." },
      { id: "yirgacheffe", name: "Ethiopia Yirgacheffe", price: 22, stock: 40, lowStockThreshold: 20, description: "Single-origin Ethiopian." },
      { id: "huila", name: "Colombia Huila", price: 20, stock: 33, lowStockThreshold: 20, description: "Single-origin Colombian." },
      { id: "decaf", name: "Decaf Swiss Water", price: 17, stock: 61, lowStockThreshold: 20, description: "Swiss Water decaf." },
    ],
    storefront: { built: false, optimized: false, artifacts: {} },
  }
}
