export function Footer() {
  return (
    <footer className="border-t border-border bg-card/30 py-12">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex flex-col items-center gap-4 md:items-start">
            <span className="text-xl font-semibold tracking-tight text-foreground">
              Blackwell
            </span>
            <p className="text-sm text-muted-foreground">
              Generative Engine Optimization for the AI-first era.
            </p>
          </div>
          
          <div className="flex flex-col items-center gap-4 md:items-end">
            <nav className="flex flex-wrap items-center justify-center gap-6">
              <a href="#problem" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Problem
              </a>
              <a href="#how-it-works" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                How it Works
              </a>
              <a href="#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Features
              </a>
              <a href="mailto:hello@blackwell.example" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Contact
              </a>
            </nav>
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} Blackwell Enterprises. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
