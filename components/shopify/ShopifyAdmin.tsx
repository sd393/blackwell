"use client"

import { useCallback, useState } from "react"
import { SIDEKICK_TASKS } from "./lib/sidekick"
import { HomeDashboard } from "./HomeDashboard"
import { Sidebar } from "./Sidebar"
import { SidekickPanel } from "./SidekickPanel"
import { TopBar } from "./TopBar"

/**
 * The Shopify admin replica for Wren Coffee Co. It deliberately holds NO store
 * state — the only mutable thing is an ephemeral `tasks` list (the §4 flourish),
 * which is the whole point: AI advice here turns into homework that piles up,
 * while the store itself never changes. Reads baseline seed data only; nothing
 * here touches Blackwell's session state.
 */
export function ShopifyAdmin() {
  const [open, setOpen] = useState(false)
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null)
  const [tasks, setTasks] = useState<string[]>([])

  const openSidekick = useCallback(() => setOpen(true), [])

  // From the Home "Ask Sidekick" box / its inline CTA: open the panel and queue
  // the prompt for the panel to auto-send.
  const ask = useCallback((text: string) => {
    setPendingPrompt(text)
    setOpen(true)
  }, [])

  const addTasks = useCallback(() => {
    // Idempotent: only ever append the 5 GEO tasks once.
    setTasks((prev) => (prev.length > 0 ? prev : SIDEKICK_TASKS))
  }, [])

  return (
    <div className="flex h-screen flex-col bg-[#F1F2F4] text-[#1A1A1A]">
      <TopBar onOpenSidekick={openSidekick} />

      <div className="flex min-h-0 flex-1">
        <Sidebar onOpenSidekick={openSidekick} />
        <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
          <HomeDashboard onAsk={ask} onOpenSidekick={openSidekick} tasks={tasks} />
        </main>
      </div>

      <SidekickPanel
        open={open}
        onClose={() => setOpen(false)}
        pendingPrompt={pendingPrompt}
        onPromptConsumed={() => setPendingPrompt(null)}
        onAddTasks={addTasks}
        tasksAdded={tasks.length > 0}
      />
    </div>
  )
}
