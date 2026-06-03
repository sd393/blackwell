"use client"

import { useEffect, useRef, useState } from "react"
import { Search } from "lucide-react"
import { gradeFor } from "./lib/geo"
import type { AuditDimension, StateSnapshot } from "./lib/types"

// The AI Visibility Scorecard, modeled on Blackwell's real client audit decks:
// a letter grade, a 0-100 composite, five dimensions with "what it measures",
// and a small competitive set. Colors shift maroon → amber → green with the
// grade, so a failing audit reads red and an optimized one reads green.

/** Tween a displayed integer toward `target` whenever it changes (~900ms). */
function useCountUp(target: number): number {
  const [value, setValue] = useState(target)
  const fromRef = useRef(target)
  const rafRef = useRef<number | null>(null)
  useEffect(() => {
    const from = fromRef.current
    if (from === target) return
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / 900, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(from + (target - from) * eased))
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
      else fromRef.current = target
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      fromRef.current = target
    }
  }, [target])
  return value
}

interface Tone {
  bar: string
  box: string
  boxBorder: string
  boxText: string
}
function toneFor(score: number): Tone {
  if (score >= 80) return { bar: "#3F9D5A", box: "#E9F2EC", boxBorder: "#BFE0CB", boxText: "#2F7D46" }
  if (score >= 60) return { bar: "#D6A53D", box: "#FBF3E2", boxBorder: "#EAD9AE", boxText: "#B7791F" }
  return { bar: "#C05050", box: "#FBEEEE", boxBorder: "#E8C9C9", boxText: "#9B2C2C" }
}
function barColor(pct: number): string {
  if (pct >= 70) return "#3F9D5A"
  if (pct >= 45) return "#D6A53D"
  return "#C05050"
}

// Illustrative category set (fictional roasters) — mirrors the competitive table
// in the real audit decks without fabricating data about actual companies.
const COMPETITORS = [
  { name: "Drift Coffee", score: 79 },
  { name: "Cardinal Roasters", score: 84 },
  { name: "Harbor & Vine", score: 81 },
]
const CATEGORY_AVG = Math.round(COMPETITORS.reduce((s, c) => s + c.score, 0) / COMPETITORS.length)

function DimensionRow({ d }: { d: AuditDimension }) {
  const pct = Math.round((d.earned / d.weight) * 100)
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-[#1B1A17]">{d.name}</span>
        <span className="shrink-0 tabular-nums text-xs text-[#8B887F]">
          <span className="font-semibold text-[#1B1A17]">{d.earned}</span>/{d.weight}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#EEEBE3]">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: barColor(pct) }} />
      </div>
      <p className="mt-1.5 text-[11px] uppercase tracking-wide text-[#A8A498]">{d.measures}</p>
      <p className="mt-1 text-[11px] leading-snug text-[#8B887F]">{d.finding}</p>
    </div>
  )
}

export function AuditScorecard({ snapshot }: { snapshot: StateSnapshot | null }) {
  const audit = snapshot?.audit
  const target = audit?.score ?? 0
  const animated = useCountUp(target)
  const before = snapshot?.previousScore
  const delta = before != null ? target - before : null
  const tone = toneFor(target)

  return (
    <section className="overflow-hidden rounded-xl border border-[#EBE9E2] bg-white">
      <div className="flex items-center justify-between border-b border-[#F0EEE7] px-5 py-3">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#8B887F]">
          <Search className="h-3.5 w-3.5" />
          AI Visibility Scorecard
        </span>
        <span className="text-xs text-[#A8A498]">{snapshot?.brand.name ?? "—"}</span>
      </div>

      {!audit ? (
        <div className="px-5 py-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-[#E2DED4] text-2xl font-bold text-[#C7C3B8]">
            —
          </div>
          <p className="mx-auto mt-3 max-w-xs text-sm text-[#8B887F]">
            Ask <span className="text-[#1B1A17]">{'"Are we showing up in AI search?"'}</span> to run the audit.
          </p>
        </div>
      ) : (
        <>
          {/* Grade + composite */}
          <div className="flex items-stretch gap-5 px-5 py-5">
            <div
              className="flex w-28 shrink-0 flex-col items-center justify-center rounded-lg border py-3"
              style={{ backgroundColor: tone.box, borderColor: tone.boxBorder }}
            >
              <span className="text-5xl font-bold leading-none tracking-tight" style={{ color: tone.boxText }}>
                {audit.grade}
              </span>
              <span className="mt-1.5 text-sm font-semibold tabular-nums" style={{ color: tone.boxText }}>
                {animated}
                <span className="text-xs font-normal opacity-70"> / 100</span>
              </span>
            </div>
            <div className="min-w-0 flex-1">
              {delta != null && delta !== 0 && before != null && (
                <div className="mb-1.5 flex items-center gap-2 text-xs">
                  <span className="rounded bg-[#FBEEEE] px-1.5 py-0.5 font-semibold text-[#9B2C2C]">
                    {gradeFor(before)} · {before}
                  </span>
                  <span className="text-[#C7C3B8]">→</span>
                  <span className="rounded px-1.5 py-0.5 font-semibold" style={{ backgroundColor: tone.box, color: tone.boxText }}>
                    {audit.grade} · {target}
                  </span>
                  <span className="font-semibold text-[#3F9D5A]">+{delta}</span>
                </div>
              )}
              <p className="text-sm leading-relaxed text-[#54514A]">{audit.summary}</p>
            </div>
          </div>

          {/* Dimensions */}
          <div className="divide-y divide-[#F0EEE7] border-t border-[#F0EEE7] px-5">
            {audit.dimensions.map((d) => (
              <DimensionRow key={d.name} d={d} />
            ))}
          </div>

          {/* Competitive position */}
          <div className="border-t border-[#F0EEE7] bg-[#FAF9F5] px-5 py-4">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8B887F]">Competitive position</div>
            <ul className="mt-2.5 space-y-1.5">
              {[
                { name: snapshot?.brand.name ?? "This store", score: target, you: true },
                ...COMPETITORS.map((c) => ({ ...c, you: false })),
              ]
                .sort((a, b) => b.score - a.score)
                .map((c) => {
                  const t = toneFor(c.score)
                  return (
                    <li key={c.name} className="flex items-center gap-3 text-xs">
                      <span className={`w-32 shrink-0 truncate ${c.you ? "font-semibold text-[#1B1A17]" : "text-[#54514A]"}`}>
                        {c.name}
                        {c.you ? " (you)" : ""}
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEEBE3]">
                        <div className="h-full rounded-full" style={{ width: `${c.score}%`, backgroundColor: t.bar }} />
                      </div>
                      <span className="w-14 shrink-0 text-right tabular-nums font-medium" style={{ color: t.boxText }}>
                        {gradeFor(c.score)} · {c.score}
                      </span>
                    </li>
                  )
                })}
            </ul>
            <p className="mt-2.5 text-[11px] leading-snug text-[#8B887F]">
              {target >= CATEGORY_AVG
                ? `After optimization, ${snapshot?.brand.name ?? "the store"} leads its category set (avg ${CATEGORY_AVG}).`
                : `Trailing the category average (${CATEGORY_AVG}) by ${CATEGORY_AVG - target} points until the gaps are fixed.`}
              {" "}Grading: A 90+, B 80-89, C 60-79, D 50-59, F below 50.
            </p>
          </div>
        </>
      )}
    </section>
  )
}
