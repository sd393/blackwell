import { getState } from "@/components/demo/lib/state"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const s = getState()
  const body =
    s.storefront.artifacts.llmsTxt ??
    `# ${s.brand.name}\n\n(No llms.txt has been generated yet. Run "improve my AI visibility" in the Blackwell demo to publish one.)\n`
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  })
}
