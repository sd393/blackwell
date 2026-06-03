"use client"

import { useEffect } from "react"
import { Download } from "lucide-react"
import type { AuditFinding } from "./lib/auditFindings"
import type { AuditResult } from "./lib/types"

// A print-ready AI Visibility Audit document, modeled on Blackwell's client audit
// decks: a graded scorecard, a worst-first findings list (problem + fix), the
// dimension breakdown, and methodology. "Download PDF" uses the browser's
// print-to-PDF so the output is high-fidelity. /audit?print=1 auto-opens print.

const SEV: Record<AuditFinding["severity"], { text: string; bg: string; border: string }> = {
  Critical: { text: "#9B2C2C", bg: "#FBEEEE", border: "#E8C9C9" },
  High: { text: "#B7791F", bg: "#FBF3E2", border: "#EAD9AE" },
  Medium: { text: "#54514A", bg: "#F0EEE7", border: "#E2DED4" },
}

function gradeTone(score: number): { text: string; bg: string; border: string } {
  if (score >= 80) return { text: "#2F7D46", bg: "#E9F2EC", border: "#BFE0CB" }
  if (score >= 60) return { text: "#B7791F", bg: "#FBF3E2", border: "#EAD9AE" }
  return { text: "#9B2C2C", bg: "#FBEEEE", border: "#E8C9C9" }
}

export function AuditReport({
  brand,
  before,
  after,
  findings,
}: {
  brand: string
  before: AuditResult
  after: AuditResult
  findings: AuditFinding[]
}) {
  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("print")) {
      const t = setTimeout(() => window.print(), 600)
      return () => clearTimeout(t)
    }
  }, [])

  const beforeTone = gradeTone(before.score)
  const afterTone = gradeTone(after.score)

  return (
    <div className="min-h-screen bg-[#F4F3EF] py-8 text-[#1B1A17] print:bg-white print:py-0">
      <style>{`@media print { .no-print { display: none !important } @page { margin: 0.75in } .pagebreak { break-before: page } }`}</style>

      <article className="mx-auto max-w-3xl bg-white px-10 py-12 shadow-sm print:max-w-none print:px-0 print:py-0 print:shadow-none">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8B887F]">Blackwell Enterprises</div>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">{brand}</h1>
            <h2 className="text-3xl font-bold tracking-tight text-[#8B887F]">AI Visibility Audit</h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#54514A]">
              How AI answer engines and shopping agents see {brand} today, what it costs the brand, and what we did about it.
            </p>
          </div>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1B1A17] px-3 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>

        {/* Scorecard */}
        <section className="mt-8 border-t border-[#EBE9E2] pt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[#8B887F]">AI Visibility Scorecard</h3>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex w-28 flex-col items-center justify-center rounded-lg border py-3" style={{ backgroundColor: beforeTone.bg, borderColor: beforeTone.border }}>
              <span className="text-[10px] font-medium uppercase tracking-wide" style={{ color: beforeTone.text }}>Before</span>
              <span className="text-4xl font-bold leading-none" style={{ color: beforeTone.text }}>{before.grade}</span>
              <span className="mt-1 text-xs font-semibold tabular-nums" style={{ color: beforeTone.text }}>{before.score} / 100</span>
            </div>
            <span className="text-2xl text-[#C7C3B8]">&rarr;</span>
            <div className="flex w-28 flex-col items-center justify-center rounded-lg border py-3" style={{ backgroundColor: afterTone.bg, borderColor: afterTone.border }}>
              <span className="text-[10px] font-medium uppercase tracking-wide" style={{ color: afterTone.text }}>After</span>
              <span className="text-4xl font-bold leading-none" style={{ color: afterTone.text }}>{after.grade}</span>
              <span className="mt-1 text-xs font-semibold tabular-nums" style={{ color: afterTone.text }}>{after.score} / 100</span>
            </div>
            <p className="ml-2 max-w-xs text-sm leading-relaxed text-[#54514A]">
              We graded {brand} on five dimensions of how AI engines treat the brand, scored 0-100 each. The composite moved from {before.grade} to {after.grade} after the structural fixes below.
            </p>
          </div>

          {/* Dimension table */}
          <table className="mt-6 w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#EBE9E2] text-left text-[11px] uppercase tracking-wide text-[#8B887F]">
                <th className="py-2 font-semibold">Dimension</th>
                <th className="py-2 text-right font-semibold">Before</th>
                <th className="py-2 text-right font-semibold">After</th>
                <th className="py-2 pl-4 font-semibold">What it measures</th>
              </tr>
            </thead>
            <tbody>
              {after.dimensions.map((d, i) => (
                <tr key={d.name} className="border-b border-[#F0EEE7] align-top">
                  <td className="py-2.5 font-medium">{d.name}</td>
                  <td className="py-2.5 text-right tabular-nums text-[#9B2C2C]">{before.dimensions[i]?.earned ?? 0}/{d.weight}</td>
                  <td className="py-2.5 text-right tabular-nums font-semibold text-[#2F7D46]">{d.earned}/{d.weight}</td>
                  <td className="py-2.5 pl-4 text-[13px] leading-snug text-[#8B887F]">{d.measures}</td>
                </tr>
              ))}
              <tr className="text-left text-sm font-semibold">
                <td className="py-2.5">Composite</td>
                <td className="py-2.5 text-right tabular-nums" style={{ color: beforeTone.text }}>{before.score} ({before.grade})</td>
                <td className="py-2.5 text-right tabular-nums" style={{ color: afterTone.text }}>{after.score} ({after.grade})</td>
                <td className="py-2.5 pl-4 text-[11px] font-normal text-[#A8A498]">A 90+, B 80-89, C 60-79, D 50-59, F below 50</td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Findings */}
        <section className="mt-10 border-t border-[#EBE9E2] pt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[#8B887F]">Findings</h3>
          <p className="mt-1 text-sm text-[#54514A]">{findings.length} findings, ordered worst first. Each names the problem, what AI does with it today, and the fix.</p>
          <div className="mt-5 space-y-6">
            {findings.map((f, i) => {
              const sev = SEV[f.severity]
              return (
                <div key={f.id} className="border-t border-[#F0EEE7] pt-5 first:border-t-0 first:pt-0">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide">
                    <span className="text-[#A8A498]">Finding {i + 1} of {findings.length}</span>
                    <span className="rounded px-1.5 py-0.5" style={{ backgroundColor: sev.bg, color: sev.text }}>{f.severity}</span>
                    <span className="text-[#A8A498]">· {f.dimension}</span>
                  </div>
                  <h4 className="mt-2 text-lg font-semibold tracking-tight">{f.title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-[#54514A]">{f.today}</p>
                  <div className="mt-3 rounded-lg border border-[#EEEBE3] bg-[#FAF9F5] p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: f.ongoing ? "#B7791F" : "#2F7D46" }}>
                      {f.ongoing ? "Ongoing work" : "Fixed"}
                    </span>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#54514A]">{f.fix}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Methodology */}
        <section className="mt-10 border-t border-[#EBE9E2] pt-6 text-[13px] leading-relaxed text-[#8B887F]">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[#8B887F]">Methodology &amp; honest framing</h3>
          <p className="mt-2">
            The score is a rubric audit of the actual storefront state, not a hardcoded number. Each dimension is computed from real signals: are the discovery files present, is the product copy entity-rich, does robots.txt welcome AI crawlers, are price and availability machine-readable. Every fix above is verifiable: view-source on the storefront for the JSON-LD, and open /llms.txt, /sitemap.xml, and /robots.txt.
          </p>
          <p className="mt-2">
            Making a store maximally legible to AI is not the same as instantly appearing in ChatGPT or Perplexity. Real-world visibility follows as those engines re-crawl and re-index the new structured layer.
          </p>
        </section>
      </article>
    </div>
  )
}
