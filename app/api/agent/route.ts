import { NextResponse } from "next/server"
import { runAgent, type ChatMessage } from "@/components/demo/lib/agent"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { messages?: ChatMessage[]; images?: number }
    const messages = Array.isArray(body.messages) ? body.messages : []
    const images = typeof body.images === "number" ? body.images : 0
    const result = await runAgent(messages, { images })
    return NextResponse.json(result)
  } catch (err) {
    console.error("[blackwell] /api/agent error:", err)
    return NextResponse.json(
      { error: "Something went wrong handling that message. Try again." },
      { status: 500 },
    )
  }
}
