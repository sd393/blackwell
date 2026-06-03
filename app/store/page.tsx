import { Storefront } from "@/components/demo/Storefront"
import { getState } from "@/components/demo/lib/state"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export const metadata = {
  title: "Wren Coffee Co.",
  description: "Small-batch, single-origin coffee, roasted to order.",
}

export default function StorePage() {
  return <Storefront state={getState()} />
}
