"use client"

import { Check, Download, Dot, Search } from "lucide-react"
import { findingsBySeverity } from "./lib/auditFindings"
import type { StateSnapshot } from "./lib/types"

// Compact audit summary for the dashboard: the grade, a findings checklist, and a
// link to the full downloadable report (/audit). Deliberately small so it sits
// next to the other widgets instead of taking over the dashboard.
export function AuditWidget({ snapshot }: { snapshot: StateSnapshot | null }) {
  const audit = snapshot?.audit
  if (!audit) return null

  const findings = findingsBySeverity()
  const resolved = findings.filter((f) => !f.ongoing).length
  const ongoing = findings.length - resolved
  const tone =
    audit.score >= 80
      ? { text: "#2F7D46", bg: "#E9F2EC", border: "#BFE0CB" }
      : audit.score >= 60
        ? { text: "#B7791F", bg: "#FBF3E2", border: "#EAD9AE" }
        : { text: "#9B2C2C", bg: "#FBEEEE", border: "#E8C9C9" }

  const sevColor: Record<string, string> = { Critical: "#9B2C2C", High: "#B7791F", Medium: "#8B887F" }

  return (
    <section className="rounded-xl border border-[#EBE9E2] bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#8B887F]">
          <Search className="h-3.5 w-3.5" />
          AI Visibility Audit
        </div>
        <span
          className="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
          style={{ backgroundColor: tone.bg, color: tone.text }}
        >
          {audit.grade} · {audit.score}/100
        </span>
      </div>

      <p className="mt-3 text-sm text-[#54514A]">
        <span className="font-semibold text-[#1B1A17]">{resolved} of {findings.length}</span> findings resolved
        {ongoing > 0 ? `, ${ongoing} ongoing` : ""}.
      </p>

      <ul className="mt-3 space-y-1.5">
        {findings.map((f) => (
          <li key={f.id} className="flex items-start gap-2 text-xs">
            {f.ongoing ? (
              <Dot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B7791F]" strokeWidth={4} />
            ) : (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3F9D5A]" strokeWidth={2.5} />
            )}
            <span className="text-[#54514A]">
              <span className="font-medium uppercase tracking-wide text-[10px]" style={{ color: sevColor[f.severity] }}>
                {f.severity}
              </span>{" "}
              {f.title}
            </span>
          </li>
        ))}
      </ul>

      <a
        href="/audit?print=1"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1B1A17] px-3 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
      >
        <Download className="h-3.5 w-3.5" />
        Download full report (PDF)
      </a>
    </section>
  )
}
