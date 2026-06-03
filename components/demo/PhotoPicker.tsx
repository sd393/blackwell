"use client"

import { useState } from "react"
import { Check } from "lucide-react"

// A mock in-app camera roll, pre-loaded with the product photos the demo needs,
// so attaching works without real photos on the machine. Rendered as an overlay
// inside whichever panel opened it (the parent must be relative + overflow-hidden).
export const CAMERA_ROLL = [
  "/coffee/dark-roast.jpg",
  "/coffee/house-blend.jpg",
  "/coffee/espresso.jpg",
  "/coffee/yirgacheffe.jpg",
  "/coffee/huila.jpg",
  "/coffee/decaf.jpg",
]

export function PhotoPicker({ onAdd, onClose }: { onAdd: (urls: string[]) => void; onClose: () => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const allSelected = selected.length === CAMERA_ROLL.length

  const toggle = (url: string) =>
    setSelected((s) => (s.includes(url) ? s.filter((u) => u !== url) : [...s, url]))

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-white">
      <div className="flex items-center justify-between border-b border-black/5 px-4 py-3 text-sm">
        <button onClick={onClose} className="font-medium text-[#0A84FF]">
          Cancel
        </button>
        <span className="font-semibold text-black">Recents</span>
        <button
          onClick={() => setSelected(allSelected ? [] : [...CAMERA_ROLL])}
          className="font-medium text-[#0A84FF]"
        >
          {allSelected ? "Clear" : "Select all"}
        </button>
      </div>

      <div className="grid flex-1 auto-rows-min grid-cols-3 gap-0.5 overflow-y-auto p-0.5">
        {CAMERA_ROLL.map((url) => {
          const isSel = selected.includes(url)
          return (
            <button key={url} onClick={() => toggle(url)} className="relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="Product photo" className="h-full w-full object-cover" />
              {isSel && <span className="absolute inset-0 bg-[#0A84FF]/15" />}
              <span
                className={`absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  isSel ? "border-white bg-[#0A84FF]" : "border-white/90 bg-black/15"
                }`}
              >
                {isSel && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
              </span>
            </button>
          )
        })}
      </div>

      <div className="border-t border-black/5 p-3">
        <button
          onClick={() => {
            onAdd(selected)
            onClose()
          }}
          disabled={selected.length === 0}
          className="w-full rounded-full bg-[#0A84FF] py-2.5 text-sm font-semibold text-white transition-colors disabled:bg-[#C7C7CC]"
        >
          {selected.length ? `Add ${selected.length} photo${selected.length > 1 ? "s" : ""}` : "Select photos"}
        </button>
      </div>
    </div>
  )
}
