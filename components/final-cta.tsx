export function FinalCta() {
  return (
    <section id="contact" className="relative py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-accent/10 via-transparent to-transparent" />
          
          <div className="relative px-6 py-16 sm:px-12 sm:py-24 text-center">
            <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
              Ready to be discovered by AI?
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">
              Join the brands already optimizing for the future of search. Get a free AI visibility audit and see exactly where you stand.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <a
                href="mailto:hello@blackwell.example"
                className="w-full rounded-lg bg-primary px-8 py-3 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto"
              >
                Book a Demo
              </a>
              <a
                href="mailto:hello@blackwell.example"
                className="w-full rounded-lg border border-border bg-secondary/50 px-8 py-3 text-base font-medium text-foreground transition-colors hover:bg-secondary sm:w-auto"
              >
                Contact Sales
              </a>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              Free visibility audit included • No credit card required
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
