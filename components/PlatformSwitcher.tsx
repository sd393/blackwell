import Link from "next/link"

// Lightweight Shopify ⇄ Blackwell toggle so a presenter can flip between the two
// apps live and type the same request into each. `variant` adapts it to the dark
// Shopify top bar vs. the light Blackwell header.

type Platform = "shopify" | "blackwell"

const HREF: Record<Platform, string> = { shopify: "/shopify", blackwell: "/demo" }

export function PlatformSwitcher({ current, variant }: { current: Platform; variant: "dark" | "light" }) {
  const track = variant === "dark" ? "bg-white/10" : "bg-[#ECEAE3]"
  const active = variant === "dark" ? "bg-white text-[#1A1A1A]" : "bg-white text-[#1B1A17] shadow-sm"
  const idle = variant === "dark" ? "text-white/70 hover:text-white" : "text-[#8B887F] hover:text-[#1B1A17]"

  const Item = ({ p, label }: { p: Platform; label: string }) =>
    p === current ? (
      <span className={`rounded-md px-2.5 py-1 text-xs font-medium ${active}`}>{label}</span>
    ) : (
      <Link href={HREF[p]} className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${idle}`}>
        {label}
      </Link>
    )

  return (
    <div className={`inline-flex items-center gap-0.5 rounded-lg p-0.5 ${track}`}>
      <Item p="shopify" label="Shopify" />
      <Item p="blackwell" label="Blackwell" />
    </div>
  )
}
