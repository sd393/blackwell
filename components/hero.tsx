export function Hero() {
  return (
    <section id="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent/10 via-background to-background" />
      
      {/* Grid pattern */}
      <div 
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-4 py-1.5 text-sm text-muted-foreground">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent"></span>
          </span>
          Generative Engine Optimization
        </div>

        <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
          Get discovered by{" "}
          <span className="text-accent">AI answer engines</span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground md:text-xl">
          Traditional SEO ranked pages for Google. GEO optimizes your brand so ChatGPT, Gemini, Perplexity, and AI shopping assistants recommend you.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a
            href="mailto:hello@blackwell.example"
            className="w-full rounded-lg bg-primary px-8 py-3 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto"
          >
            Book a Demo
          </a>
          <a
            href="#how-it-works"
            className="w-full rounded-lg border border-border bg-secondary/50 px-8 py-3 text-base font-medium text-foreground transition-colors hover:bg-secondary sm:w-auto"
          >
            See How It Works
          </a>
        </div>

        {/* AI Engine logos/badges */}
        <div className="mt-16 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
          <span>Optimize for:</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {["ChatGPT", "Gemini", "Perplexity", "Claude", "Amazon Rufus"].map((engine) => (
              <span
                key={engine}
                className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-card-foreground"
              >
                {engine}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  )
}
