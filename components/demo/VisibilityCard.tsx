"use client"

import { useEffect, useRef, useState } from "react"
import { Award, ChevronDown, Sparkles } from "lucide-react"
import type { AuditDimension, StateSnapshot } from "./lib/types"

/** Tween a displayed integer toward `target` whenever it changes (~900ms). */
function useCountUp(target: number): number {
  const [value, setValue] = useState(target)
  const fromRef = useRef(target)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const from = fromRef.current
    if (from === target) return
    const start = performance.now()
    const duration = 900
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3) // easeOutCubic
      setValue(Math.round(from + (target - from) * eased))
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        fromRef.current = target
      }
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      fromRef.current = target
    }
  }, [target])

  return value
}

function DimensionRow({ d }: { d: AuditDimension }) {
  const pct = Math.round((d.earned / d.weight) * 100)
  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#1B1A17]">{d.name}</span>
        <span className="tabular-nums text-[#8B887F]">
          {d.earned}/{d.weight}
        </span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#EEEBE3]">
        <div className="h-full rounded-full bg-[#3F9D5A] transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-[#8B887F]">{d.finding}</p>
    </div>
  )
}

function AiPreview({ optimized }: { optimized: boolean }) {
  const [text, setText] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [live, setLive] = useState(false)

  const run = async () => {
    setLoading(true)
    setText(null)
    try {
      const res = await fetch("/api/ai-preview", { method: "POST" })
      const data = (await res.json()) as { text: string; live: boolean }
      setText(data.text)
      setLive(data.live)
    } catch {
      setText("Couldn't reach the assistant just now.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-4 rounded-lg border border-[#EEEBE3] bg-[#FAF9F5] p-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium text-[#1B1A17]">
          <Sparkles className="h-3.5 w-3.5 text-[#3F9D5A]" />
          How an AI assistant sees your store
        </span>
        <button
          onClick={run}
          disabled={loading}
          className="rounded-md border border-[#E2DFD7] bg-white px-2.5 py-1 text-[11px] text-[#54514A] transition-colors hover:text-[#1B1A17] disabled:opacity-50"
        >
          {loading ? "Asking…" : text ? "Re-run" : "Preview"}
        </button>
      </div>
      {text && (
        <p className="mt-2 text-[11px] leading-relaxed text-[#54514A]">
          <span className="italic">&ldquo;{text}&rdquo;</span>
        </p>
      )}
      <p className="mt-2 text-[10px] leading-snug text-[#A8A498]">
        Given your store&rsquo;s current data, here&rsquo;s how an assistant would represent you{" "}
        {optimized ? "with structured data + llms.txt" : "with no structured data"}.
        {!live && text ? " (Representative example — set OPENAI_API_KEY for a live call.)" : ""}
      </p>
    </div>
  )
}

export function VisibilityCard({ snapshot }: { snapshot: StateSnapshot | null }) {
  const [open, setOpen] = useState(false)
  const audit = snapshot?.audit
  const target = audit?.score ?? 0
  const animated = useCountUp(target)
  const optimized = snapshot?.storefront.optimized ?? false
  const before = snapshot?.previousScore
  const delta = before != null ? target - before : null

  return (
    <section className="rounded-xl border border-[#EBE9E2] bg-white p-5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B887F]">
        <Award className="h-3.5 w-3.5" />
        AI visibility
      </div>

      {audit ? (
        <>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-bold tabular-nums tracking-tight text-[#1B1A17]">{animated}</span>
              <span className="text-base text-[#8B887F]">/ 100</span>
            </div>
            {delta != null && delta !== 0 && (
              <span className="flex items-center gap-0.5 text-sm font-semibold text-[#3F9D5A]">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                  <path d="M3 9L9 3M9 3H4M9 3V8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {delta > 0 ? "+" : ""}
                {delta}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#8B887F]">{delta != null ? "since setup" : "audited"}</p>

          <button
            onClick={() => setOpen((o) => !o)}
            className="mt-3 flex items-center gap-1 text-xs text-[#8B887F] transition-colors hover:text-[#1B1A17]"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
            {open ? "Hide" : "Show"} breakdown
          </button>
          {open && (
            <div className="mt-1 divide-y divide-[#F0EEE7] border-t border-[#F0EEE7]">
              {audit.dimensions.map((d) => (
                <DimensionRow key={d.name} d={d} />
              ))}
            </div>
          )}

          {snapshot?.storefront.built && <AiPreview optimized={optimized} />}
        </>
      ) : (
        <>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-4xl font-bold tabular-nums tracking-tight text-[#C7C3B8]">—</span>
            <span className="text-base text-[#8B887F]">/ 100</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#8B887F]">
            Ask Blackwell &ldquo;how visible am I in AI search?&rdquo; to run an audit.
          </p>
        </>
      )}
    </section>
  )
}
