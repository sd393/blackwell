import type OpenAI from "openai"
import { auditVisibility, optimizeGeo } from "./geo"
import { getState } from "./state"
import { buildStorefront } from "./storefront"
import type { Product } from "./types"

// Tool schemas in OpenAI's function-calling shape. (The prompt's schemas are
// Anthropic-style `input_schema`; here they're adapted to `parameters` since
// the user asked to use OpenAI instead of Anthropic.)
export const TOOLS: OpenAI.Chat.Completions.ChatCompletionFunctionTool[] = [
  {
    type: "function",
    function: {
      name: "build_storefront",
      description:
        "Generate and publish a storefront for the active brand using its products. Call when the owner asks to set up, build, or launch their store.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "get_visibility",
      description:
        "Audit the live storefront's AI visibility (how legible it is to AI search and shopping agents). Returns a 0-100 score with a per-dimension breakdown and findings. Call when the owner asks about AI visibility, GEO, or how they show up in AI search.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "optimize_geo",
      description:
        "Apply AI-visibility fixes to the storefront: generate llms.txt, inject structured data (JSON-LD), enrich product descriptions, write structured product metafields (origin, roast level, process, tasting notes) and expose them in the product schema, add sitemap.xml and an AI-friendly robots.txt. Re-audits afterward. Call after get_visibility when the score is low, or when the owner asks to improve visibility or to modify their product schema / metafields so LLMs cite products.",
      parameters: { type: "object", properties: {}, required: [] },
    },
  },
  {
    type: "function",
    function: {
      name: "update_inventory",
      description:
        "Set or adjust the stock count for a product. Use `adjust` for relative changes (e.g. +100 on restock) or `set` for an absolute count.",
      parameters: {
        type: "object",
        properties: {
          product: { type: "string", description: "Product name or id." },
          adjust: { type: "number", description: "Relative change, e.g. 100 or -10." },
          set: { type: "number", description: "Absolute new stock count." },
        },
        required: ["product"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_inventory",
      description:
        "Return current stock for all products, flagging any at or below their low-stock threshold. Use lowStockOnly to return just the low ones.",
      parameters: {
        type: "object",
        properties: {
          lowStockOnly: { type: "boolean", description: "Only return low-stock items." },
        },
        required: [],
      },
    },
  },
]

export const TOOL_NAMES = TOOLS.map((t) => t.function.name)

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// Artificial latency so each action reads as real work happening (building a
// store, restructuring data for GEO) rather than an instant flip. Tuned for the
// live demo: the dashboard shows a working state, then the cards settle.
const LATENCY: Record<string, number> = {
  build_storefront: 1500,
  get_visibility: 1100,
  optimize_geo: 2400,
  update_inventory: 600,
  check_inventory: 450,
}

function isLow(p: Product): boolean {
  return p.stock <= p.lowStockThreshold
}

function findProduct(query: string): Product | undefined {
  const s = getState()
  const q = query.trim().toLowerCase()
  return (
    s.products.find((p) => p.id.toLowerCase() === q) ||
    s.products.find((p) => p.name.toLowerCase() === q) ||
    s.products.find((p) => p.name.toLowerCase().includes(q) || q.includes(p.name.toLowerCase())) ||
    s.products.find((p) => p.id.toLowerCase().includes(q))
  )
}

function publicProduct(p: Product) {
  return {
    id: p.id,
    name: p.name,
    price: p.price,
    stock: p.stock,
    lowStockThreshold: p.lowStockThreshold,
    low: isLow(p),
  }
}

/** Dispatch a tool call to the matching lib function, mutating/reading state. */
export async function runTool(name: string, input: Record<string, unknown>): Promise<unknown> {
  if (LATENCY[name]) await sleep(LATENCY[name])
  switch (name) {
    case "build_storefront":
      return buildStorefront()

    case "get_visibility": {
      const result = auditVisibility()
      // Persist so the dashboard shows this score before any optimize animates it.
      getState().lastAudit = result
      return result
    }

    case "optimize_geo":
      return optimizeGeo()

    case "update_inventory": {
      const product = String(input.product ?? "")
      const p = findProduct(product)
      if (!p) {
        return { error: `No product matched "${product}".`, products: getState().products.map(publicProduct) }
      }
      if (typeof input.set === "number") {
        p.stock = Math.max(0, Math.round(input.set))
      } else if (typeof input.adjust === "number") {
        p.stock = Math.max(0, p.stock + Math.round(input.adjust))
      }
      return { updated: publicProduct(p) }
    }

    case "check_inventory": {
      const lowStockOnly = input.lowStockOnly === true
      const all = getState().products.map(publicProduct)
      const items = lowStockOnly ? all.filter((p) => p.low) : all
      return { items, lowStockCount: all.filter((p) => p.low).length }
    }

    default:
      return { error: `Unknown tool: ${name}` }
  }
}
