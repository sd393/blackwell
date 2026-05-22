import { Navigation } from "@/components/navigation"
import { Hero } from "@/components/hero"
import { Problem } from "@/components/problem"
import { HowItWorks } from "@/components/how-it-works"
import { Features } from "@/components/features"
import { SocialProof } from "@/components/social-proof"
import { FinalCta } from "@/components/final-cta"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen">
      <Navigation />
      <Hero />
      <Problem />
      <HowItWorks />
      <Features />
      <SocialProof />
      <FinalCta />
      <Footer />
    </main>
  )
}
