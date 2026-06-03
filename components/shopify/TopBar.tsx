"use client"

import { Bell, Search } from "lucide-react"
import { PlatformSwitcher } from "@/components/PlatformSwitcher"
import { ShopifyBrand, SidekickAvatar } from "./ShopifyBrand"

export function TopBar({ onOpenSidekick }: { onOpenSidekick: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-[#1A1A1A] px-3 lg:px-4">
      {/* Left: brand */}
      <div className="flex w-56 shrink-0 items-center">
        <ShopifyBrand />
      </div>

      {/* Center: search */}
      <div className="flex flex-1 justify-center">
        <button
          className="flex h-8 w-full max-w-xl items-center gap-2 rounded-lg bg-white/95 px-3 text-left text-[13px] text-[#8A8A8A] transition-colors hover:bg-white"
          aria-label="Search"
        >
          <Search className="h-4 w-4 text-[#8A8A8A]" />
          <span className="flex-1">Search</span>
          <kbd className="rounded border border-[#E3E3E3] bg-[#F1F2F4] px-1.5 py-0.5 text-[10px] font-medium text-[#616161]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: switcher, sidekick, notifications, account */}
      <div className="flex shrink-0 items-center gap-2">
        <PlatformSwitcher current="shopify" variant="dark" />
        <button
          onClick={onOpenSidekick}
          aria-label="Open Sidekick"
          className="rounded-lg p-1 transition-transform hover:scale-105"
        >
          <SidekickAvatar className="h-7 w-7" />
        </button>
        <button aria-label="Notifications" className="relative rounded-lg p-1.5 text-white/80 hover:bg-white/10">
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#E5484D] ring-2 ring-[#1A1A1A]" />
        </button>
        <button className="flex items-center gap-2 rounded-lg bg-white/10 py-1 pl-1 pr-2.5 text-white hover:bg-white/15">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#5B8A3C] text-[11px] font-semibold">
            WC
          </span>
          <span className="hidden text-[13px] font-medium sm:inline">Wren Coffee</span>
        </button>
      </div>
    </header>
  )
}
