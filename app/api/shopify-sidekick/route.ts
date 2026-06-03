import { NextResponse } from "next/server"
import OpenAI from "openai"
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions"
import {
  buildDraftDescriptions,
  genericCannedReply,
  isGeoAuditIntent,
  SIDEKICK_AUDIT_RESPONSE,
  SIDEKICK_GENERIC_FALLBACK,
  SIDEKICK_SYSTEM_PROMPT,
  type SidekickMessage,
} from "@/components/shopify/lib/sidekick"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const MODEL = process.env.BLACKWELL_MODEL ?? "gpt-4o"

interface SidekickResponse {
  text: string
  /** True only on the GEO-audit reply, so the panel renders the action buttons. */
  auditActions?: boolean
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { messages?: SidekickMessage[]; action?: string }
    const messages = Array.isArray(body.messages) ? body.messages : []

    // 1. Explicit action from the audit buttons: drop drafted copy into the chat.
    if (body.action === "draft_descriptions") {
      return NextResponse.json({ text: buildDraftDescriptions() } satisfies SidekickResponse)
    }

    const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? ""

    // 2. The money shot — deterministic so it lands the same way every demo.
    if (isGeoAuditIntent(lastUser)) {
      return NextResponse.json({ text: SIDEKICK_AUDIT_RESPONSE, auditActions: true } satisfies SidekickResponse)
    }

    // 3. Everything else is free-form chat — live LLM, with NO tools (Sidekick
    //    is advice-only by construction and cannot mutate the store).
    if (process.env.OPENAI_API_KEY) {
      try {
        const client = new OpenAI()
        const chat: ChatCompletionMessageParam[] = [
          { role: "system", content: SIDEKICK_SYSTEM_PROMPT },
          ...messages.map((m) => ({ role: m.role, content: m.content }) as ChatCompletionMessageParam),
        ]
        const res = await client.chat.completions.create({ model: MODEL, max_tokens: 600, messages: chat })
        const text = res.choices[0]?.message?.content?.trim()
        if (text) return NextResponse.json({ text } satisfies SidekickResponse)
      } catch (err) {
        console.error("[sidekick] OpenAI call failed, using canned fallback:", err)
      }
    }

    // 4. No key / model error → deterministic canned replies keep the demo alive.
    const canned = genericCannedReply(lastUser) ?? SIDEKICK_GENERIC_FALLBACK
    return NextResponse.json({ text: canned } satisfies SidekickResponse)
  } catch (err) {
    console.error("[sidekick] /api/shopify-sidekick error:", err)
    return NextResponse.json(
      { text: "Something went wrong on my end. Mind trying that again?" } satisfies SidekickResponse,
      { status: 500 },
    )
  }
}
