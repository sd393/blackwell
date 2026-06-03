import { NextResponse } from "next/server"
import { snapshot } from "@/components/demo/lib/state"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json({ snapshot: snapshot() })
}
