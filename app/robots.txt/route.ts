import { getState } from "@/components/demo/lib/state"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const s = getState()
  // Pre-optimize: a basic robots that doesn't address AI crawlers (so the audit
  // honestly docks crawlability). Post-optimize: the generated AI-friendly one.
  const body =
    s.storefront.artifacts.robotsTxt ??
    `User-agent: *\nAllow: /\n`
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  })
}
