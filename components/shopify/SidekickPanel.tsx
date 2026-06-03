"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowUp, FileText, ListPlus, X } from "lucide-react"
import { Markdown } from "@/components/demo/Markdown"
import { SidekickAvatar } from "./ShopifyBrand"

interface SkMessage {
  id: string
  role: "user" | "assistant"
  content: string
  /** "audit" → render the Draft / Add-tasks action buttons under this message. */
  actions?: "audit"
}

interface SidekickResponse {
  text: string
  auditActions?: boolean
}

const CHIPS = [
  "Modify the product schema and metafields so LLMs cite my products more reliably",
  "Am I showing up in ChatGPT and AI search?",
  "Summarize today's sales",
  "Help me write a discount",
]

let idc = 0
const nextId = () => `sk${++idc}`

export function SidekickPanel({
  open,
  onClose,
  pendingPrompt,
  onPromptConsumed,
  onAddTasks,
  tasksAdded,
}: {
  open: boolean
  onClose: () => void
  pendingPrompt: string | null
  onPromptConsumed: () => void
  onAddTasks: () => void
  tasksAdded: boolean
}) {
  const [messages, setMessages] = useState<SkMessage[]>([])
  const [busy, setBusy] = useState(false)
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, busy])

  const post = useCallback(
    async (history: SkMessage[], action?: string): Promise<SidekickResponse> => {
      const res = await fetch("/api/shopify-sidekick", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
          action,
        }),
      })
      return (await res.json()) as SidekickResponse
    },
    [],
  )

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || busy) return
      const userMsg: SkMessage = { id: nextId(), role: "user", content: trimmed }
      const history = [...messages, userMsg]
      setMessages(history)
      setBusy(true)
      try {
        const data = await post(history)
        setMessages((m) => [
          ...m,
          { id: nextId(), role: "assistant", content: data.text, actions: data.auditActions ? "audit" : undefined },
        ])
      } catch {
        setMessages((m) => [
          ...m,
          { id: nextId(), role: "assistant", content: "Something went wrong on my end. Mind trying that again?" },
        ])
      } finally {
        setBusy(false)
      }
    },
    [busy, messages, post],
  )

  // Auto-send a prompt handed in from the Home "Ask Sidekick" box / chips.
  useEffect(() => {
    if (open && pendingPrompt) {
      send(pendingPrompt)
      onPromptConsumed()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt])

  const draftDescriptions = useCallback(async () => {
    if (busy) return
    setBusy(true)
    try {
      const data = await post(messages, "draft_descriptions")
      setMessages((m) => [...m, { id: nextId(), role: "assistant", content: data.text }])
    } finally {
      setBusy(false)
    }
  }, [busy, messages, post])

  const addTasks = useCallback(() => {
    if (tasksAdded) return
    onAddTasks()
    setMessages((m) => [
      ...m,
      {
        id: nextId(),
        role: "assistant",
        content:
          "Done — I've added those 5 tasks to your admin Home. You can work through them there. Just a heads-up: I can draft and advise, but I can't install apps, host files, write metafields, or edit your theme for you — those steps are yours (or a developer's) to deploy.",
      },
    ])
  }, [tasksAdded, onAddTasks])

  const submit = () => {
    if (!input.trim() || busy) return
    send(input)
    setInput("")
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/20 transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden
      />

      {/* Slide-over */}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-screen w-[400px] max-w-[92vw] flex-col bg-white shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Sidekick"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3E3E3] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <SidekickAvatar className="h-7 w-7" />
            <div className="leading-tight">
              <div className="text-sm font-semibold text-[#1A1A1A]">Sidekick</div>
              <div className="text-[11px] text-[#8A8A8A]">Shopify&rsquo;s AI assistant</div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Sidekick"
            className="rounded-lg p-1.5 text-[#616161] hover:bg-[#F1F2F4]"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <div className="pt-4">
              <div className="flex flex-col items-center text-center">
                <SidekickAvatar className="h-12 w-12" />
                <p className="mt-3 text-[15px] font-semibold text-[#1A1A1A]">How can I help, Wren Coffee?</p>
                <p className="mt-1 text-[13px] text-[#616161]">
                  Ask about your store, marketing, or how you show up in AI search.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                {CHIPS.map((c) => (
                  <button
                    key={c}
                    onClick={() => send(c)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#E3E3E3] px-3.5 py-2.5 text-left text-[13px] text-[#1A1A1A] transition-colors hover:border-[#B5B5B5] hover:bg-[#FAFAFA]"
                  >
                    {c}
                    <span className="text-[#8A8A8A]">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id}>
              {m.role === "user" ? (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#F1F2F4] px-3.5 py-2 text-[14px] leading-relaxed text-[#1A1A1A]">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div className="flex gap-2.5">
                  <SidekickAvatar className="mt-0.5 h-6 w-6" />
                  <div className="min-w-0 flex-1">
                    <div className="whitespace-pre-wrap text-[14px] leading-relaxed text-[#1A1A1A]">
                      <Markdown text={m.content} />
                    </div>
                    {m.actions === "audit" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          onClick={draftDescriptions}
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1A1A] px-3 py-1.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Draft descriptions &amp; metafields
                        </button>
                        <button
                          onClick={addTasks}
                          disabled={tasksAdded}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E3E3] bg-white px-3 py-1.5 text-[13px] font-medium text-[#1A1A1A] transition-colors hover:bg-[#F6F6F7] disabled:opacity-50"
                        >
                          <ListPlus className="h-3.5 w-3.5" />
                          {tasksAdded ? "Added to admin ✓" : "Add these 5 tasks to my admin"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          {busy && (
            <div className="flex gap-2.5">
              <SidekickAvatar className="mt-0.5 h-6 w-6" />
              <div className="flex items-center gap-1 rounded-2xl bg-[#F1F2F4] px-3.5 py-3">
                <Dot /> <Dot delay="160ms" /> <Dot delay="320ms" />
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-[#E3E3E3] p-3">
          <div className="flex items-end gap-2 rounded-xl border border-[#D1D1D6] bg-white px-3 py-1.5 focus-within:border-[#5B5BF0]">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              rows={1}
              placeholder="Message Sidekick…"
              className="max-h-28 flex-1 resize-none bg-transparent py-1 text-[14px] text-[#1A1A1A] placeholder:text-[#8A8A8A] focus:outline-none"
            />
            <button
              onClick={submit}
              disabled={!input.trim() || busy}
              aria-label="Send"
              className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1A1A1A] text-white transition-opacity hover:opacity-90 disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

function Dot({ delay = "0ms" }: { delay?: string }) {
  return <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#B5B5B5]" style={{ animationDelay: delay }} />
}
