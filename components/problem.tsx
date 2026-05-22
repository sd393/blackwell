export function Problem() {
  return (
    <section id="problem" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-accent">
            The Problem
          </p>
          <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            AI assistants now decide what gets recommended
          </h2>
          <p className="mt-6 text-pretty text-lg text-muted-foreground">
            Millions of consumers are asking AI for product recommendations, research, and purchasing decisions. If your brand isn&apos;t optimized for these AI engines, you&apos;re invisible to them.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {[
            {
              stat: "40%",
              label: "of product searches",
              description: "now start with AI assistants instead of traditional search engines",
            },
            {
              stat: "73%",
              label: "of AI recommendations",
              description: "come from brands with properly structured, authoritative data",
            },
            {
              stat: "0%",
              label: "visibility",
              description: "is what most brands have in AI answer engines today",
            },
          ].map((item, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-card p-8 text-center"
            >
              <p className="text-4xl font-bold text-accent">{item.stat}</p>
              <p className="mt-2 text-sm font-medium text-foreground">{item.label}</p>
              <p className="mt-3 text-sm text-muted-foreground">{item.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-2xl border border-border bg-card/50 p-8 md:p-12">
          <div className="flex flex-col items-center gap-6 text-center md:flex-row md:text-left">
            <div className="flex-shrink-0">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
                <svg
                  className="h-8 w-8 text-accent"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
                  />
                </svg>
              </div>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-foreground">
                Traditional SEO isn&apos;t enough anymore
              </h3>
              <p className="mt-2 text-muted-foreground">
                AI models don&apos;t crawl your website the same way search engines do. They synthesize information from multiple sources, prioritizing structured data, authoritative signals, and semantic relevance. Without GEO, you&apos;re leaving your AI visibility to chance.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
