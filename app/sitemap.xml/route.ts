import { getState } from "@/components/demo/lib/state"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const s = getState()
  const xml = s.storefront.artifacts.sitemapXml
  // Pre-optimize there is genuinely no sitemap — return 404 so the before/after
  // is real and verifiable.
  if (!xml) {
    return new Response("Not found — no sitemap has been generated yet.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    })
  }
  return new Response(xml, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  })
}
