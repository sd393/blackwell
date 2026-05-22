export function SocialProof() {
  const metrics = [
    {
      value: "10M+",
      label: "AI queries analyzed",
    },
    {
      value: "3.2x",
      label: "avg. visibility increase",
    },
    {
      value: "500+",
      label: "brands optimized",
    },
    {
      value: "47%",
      label: "more AI citations",
    },
  ]

  return (
    <section className="relative py-16 md:py-24 border-y border-border bg-card/30">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="text-center">
              <p className="text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
                {metric.value}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
