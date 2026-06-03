"use client"

import {
  BadgePercent,
  BarChart3,
  Bot,
  Globe,
  Home,
  LayoutGrid,
  type LucideIcon,
  Megaphone,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Users,
  Wallet,
} from "lucide-react"
import { useState } from "react"

interface NavItem {
  label: string
  icon: LucideIcon
}

const PRIMARY: NavItem[] = [
  { label: "Home", icon: Home },
  { label: "Orders", icon: ShoppingBag },
  { label: "Products", icon: Tag },
  { label: "Customers", icon: Users },
  { label: "Marketing", icon: Megaphone },
  { label: "Discounts", icon: BadgePercent },
  { label: "Content", icon: LayoutGrid },
  { label: "Markets", icon: Globe },
  { label: "Finance", icon: Wallet },
  { label: "Analytics", icon: BarChart3 },
]

const CHANNELS: NavItem[] = [
  { label: "Online Store", icon: Store },
  { label: "Agentic", icon: Bot },
]

const APPS: NavItem[] = [
  { label: "Email by Shopify", icon: Megaphone },
  { label: "Search & Discovery", icon: BarChart3 },
]

function Group({ title, items, active }: { title?: string; items: NavItem[]; active: string }) {
  return (
    <div className="px-2">
      {title && (
        <div className="px-2 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-[#8A8A8A]">{title}</div>
      )}
      <ul className="space-y-0.5">
        {items.map(({ label, icon: Icon }) => {
          const isActive = label === active
          return (
            <li key={label}>
              <button
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-[7px] text-[13px] transition-colors ${
                  isActive
                    ? "bg-white font-medium text-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-[#444] hover:bg-[#E7E8EA]"
                }`}
              >
                <Icon className={`h-[18px] w-[18px] ${isActive ? "text-[#1A1A1A]" : "text-[#5C5C5C]"}`} strokeWidth={2} />
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function Sidebar({ onOpenSidekick }: { onOpenSidekick: () => void }) {
  const [active] = useState("Home")

  return (
    <aside className="hidden w-56 shrink-0 flex-col justify-between overflow-y-auto pb-3 pt-1 md:flex">
      <div>
        <Group items={PRIMARY} active={active} />
        <Group title="Sales channels" items={CHANNELS} active={active} />
        <Group title="Apps" items={APPS} active={active} />
      </div>

      <div className="px-2">
        <ul className="space-y-0.5 border-t border-[#E3E3E3] pt-2">
          <li>
            <button
              onClick={onOpenSidekick}
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-[7px] text-[13px] text-[#444] transition-colors hover:bg-[#E7E8EA]"
            >
              <Sparkles className="h-[18px] w-[18px] text-[#5C5C5C]" strokeWidth={2} />
              Sidekick
            </button>
          </li>
          <li>
            <button className="flex w-full items-center gap-2.5 rounded-lg px-2 py-[7px] text-[13px] text-[#444] transition-colors hover:bg-[#E7E8EA]">
              <Settings className="h-[18px] w-[18px] text-[#5C5C5C]" strokeWidth={2} />
              Settings
            </button>
          </li>
        </ul>
      </div>
    </aside>
  )
}
