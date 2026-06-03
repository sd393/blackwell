import { NextResponse } from "next/server"
import { resetState, snapshot } from "@/components/demo/lib/state"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  resetState()
  return NextResponse.json({ snapshot: snapshot() })
}
