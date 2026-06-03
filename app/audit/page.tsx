import { AuditReport } from "@/components/demo/AuditReport"
import { applyGeoOptimization, auditVisibility } from "@/components/demo/lib/geo"
import { findingsBySeverity } from "@/components/demo/lib/auditFindings"
import { makeSeed } from "@/components/demo/lib/seed"
import type { StoreState } from "@/components/demo/lib/types"

export const metadata = {
  title: "Wren Coffee Co. — AI Visibility Audit",
  description: "Blackwell's AI-visibility audit: scorecard, findings, and fixes.",
}

function builtSeed(): StoreState {
  const s = makeSeed()
  s.storefront.built = true
  return s
}

// The report is a complete, downloadable document. The before/after are computed
// deterministically from the seed (built-but-thin vs fully enriched) so the audit
// reads the same every time, independent of where the live demo currently sits.
export default function AuditPage() {
  const before = auditVisibility(builtSeed())
  const optimized = builtSeed()
  applyGeoOptimization(optimized)
  const after = auditVisibility(optimized)

  return (
    <AuditReport
      brand={makeSeed().brand.name}
      before={before}
      after={after}
      findings={findingsBySeverity()}
    />
  )
}
