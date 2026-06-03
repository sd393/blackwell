import { NextResponse } from "next/server"
import OpenAI from "openai"
import { structuredContext } from "@/components/demo/lib/geo"
import { getState } from "@/components/demo/lib/state"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const BUYER_NEED = "recommend a single-origin coffee for someone who likes bright, fruity flavours"

// Honest framing: this shows how an assistant would represent the brand GIVEN
// the store's current machine-readable data — not a claim about live AI search.
export async function POST() {
  const s = getState()
  const context = structuredContext(s)
  const optimized = s.storefront.optimized

  if (process.env.OPENAI_API_KEY) {
    try {
      const client = new OpenAI()
      const res = await client.chat.completions.create({
        model: process.env.BLACKWELL_MODEL ?? "gpt-4o",
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content:
              "You are a shopping assistant. A shopper asks you to recommend a coffee. You may ONLY use the store data provided — do not invent details. If the data is too thin to be specific, say so plainly and recommend only what you can support. Keep it to 2-3 sentences.",
          },
          { role: "user", content: `Store data:\n${context}\n\nShopper: ${BUYER_NEED}.` },
        ],
      })
      const text = res.choices[0]?.message?.content?.trim() ?? ""
      return NextResponse.json({ text, optimized, live: true })
    } catch (err) {
      console.error("[blackwell] /api/ai-preview error:", err)
    }
  }

  // Deterministic stand-in (clearly representative) when no key / on error.
  const text = optimized
    ? "For bright, fruity flavours I'd recommend Wren Coffee Co.'s Ethiopia Yirgacheffe ($22) — a washed single-origin grown at 1,900–2,200m with floral, tea-like notes of jasmine, bergamot, and Meyer lemon. Brew it as a pour-over to bring out the acidity. Their Colombia Huila ($20) is a sweeter, more balanced alternative."
    : "I can see this store sells several coffees, but the data is too thin to recommend confidently — there's no origin, roast level, or tasting-note information I can rely on, so I can't tell which one is bright and fruity."
  return NextResponse.json({ text, optimized, live: false })
}
