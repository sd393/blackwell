import { Dashboard } from "@/components/demo/Dashboard"

export const metadata = {
  title: "Blackwell — Live Demo",
  description:
    "Talk to Blackwell, your AI store manager. One agent builds your storefront, enriches product data, and runs an AI-visibility audit — across SMS, the storefront, and a live dashboard.",
}

export default function DemoPage() {
  return <Dashboard />
}
