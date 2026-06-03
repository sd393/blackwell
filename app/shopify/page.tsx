import { Inter } from "next/font/google"
import { ShopifyAdmin } from "@/components/shopify/ShopifyAdmin"

// Inter is the closest open substitute for Shopify Sans — scoped to this route so
// the Shopify mock feels like its own world, distinct from Blackwell's Geist.
const inter = Inter({ subsets: ["latin"] })

export const metadata = {
  title: "Wren Coffee — Shopify admin (replica)",
  description: "A side-by-side contrast: Shopify's Sidekick advises on a GEO audit; Blackwell just does it.",
}

export default function ShopifyPage() {
  return (
    <div className={inter.className}>
      <ShopifyAdmin />
    </div>
  )
}
