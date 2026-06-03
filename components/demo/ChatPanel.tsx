"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUp, MessageSquareText, Paperclip, X } from "lucide-react"
import { Markdown } from "./Markdown"
import { PhotoPicker } from "./PhotoPicker"

export interface ChatBubble {
  id: string
  role: "user" | "assistant"
  content: string
  /** Object URLs of any attached product photos. */
  images?: string[]
  /** When true, the assistant text reveals with a typewriter effect. */
  animate?: boolean
}

// Persists across ChatPanel remounts (e.g. switching tabs) so each message only
// ever types out once; switching back shows the full text.
const typedMessageIds = new Set<string>()

/** Reveals text character-by-character — a lightweight stand-in for streaming. */
function TypewriterText({ id, text }: { id: string; text: string }) {
  const [shown, setShown] = useState(() => (typedMessageIds.has(id) ? text : ""))
  useEffect(() => {
    if (typedMessageIds.has(id)) {
      setShown(text)
      return
    }
    setShown("")
    let i = 0
    const step = Math.max(1, Math.round(text.length / 90))
    const timer = setInterval(() => {
      i += step
      if (i >= text.length) {
        setShown(text)
        typedMessageIds.add(id)
        clearInterval(timer)
      } else {
        setShown(text.slice(0, i))
      }
    }, 16)
    return () => clearInterval(timer)
  }, [id, text])
  return shown === text ? <Markdown text={text} /> : <>{shown}</>
}

const SUGGESTIONS = [
  "Set up my store and enrich all my products",
  "Restock anything that's low",
  "Run an AI-visibility audit",
  "Do all of it",
]

function Thumbs({ images }: { images: string[] }) {
  return (
    <div className="mb-1.5 grid grid-cols-3 gap-1">
      {images.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={src} alt="Attached product photo" className="aspect-square w-full rounded-lg object-cover" />
      ))}
    </div>
  )
}

export function ChatPanel({
  messages,
  busy,
  onSend,
}: {
  messages: ChatBubble[]
  busy: boolean
  onSend: (text: string, images?: string[]) => void
}) {
  const [input, setInput] = useState("")
  const [pending, setPending] = useState<string[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, busy])

  const submit = () => {
    if ((!input.trim() && pending.length === 0) || busy) return
    onSend(input.trim(), pending.length ? pending : undefined)
    setInput("")
    setPending([])
  }

  const showSuggestions = messages.length <= 1

  return (
    <div className="relative flex h-[calc(100vh-7.5rem)] flex-col overflow-hidden rounded-2xl bg-[#F4F3EF] p-4">
      <div className="flex items-center gap-1.5 px-1 pb-3 text-xs font-medium text-[#8B887F]">
        <MessageSquareText className="h-3.5 w-3.5" />
        Text thread
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-1">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={
                (m.role === "user"
                  ? "max-w-[82%] rounded-2xl rounded-br-md bg-[#DDE4F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#33415E]"
                  : "max-w-[88%] rounded-2xl rounded-bl-md border border-[#ECEAE3] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#26251F]") +
                " whitespace-pre-wrap"
              }
            >
              {m.images && m.images.length > 0 && <Thumbs images={m.images} />}
              {m.content &&
                (m.role === "assistant" ? (
                  m.animate ? (
                    <TypewriterText id={m.id} text={m.content} />
                  ) : (
                    <Markdown text={m.content} />
                  )
                ) : (
                  m.content
                ))}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[#ECEAE3] bg-white px-4 py-3">
              <Dot /> <Dot delay="150ms" /> <Dot delay="300ms" />
            </div>
          </div>
        )}

        {showSuggestions && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => onSend(s)}
                disabled={busy}
                className="rounded-full border border-[#E2DFD7] bg-white px-3 py-1.5 text-xs text-[#54514A] transition-colors hover:border-[#D5D1C7] hover:text-[#1B1A17] disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pt-3">
        {pending.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2 px-1">
            {pending.map((src, i) => (
              <div key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="Attached product photo" className="h-14 w-14 rounded-lg object-cover" />
                <button
                  onClick={() => setPending((p) => p.filter((_, j) => j !== i))}
                  aria-label="Remove photo"
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#1B1A17] text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-end gap-1.5 rounded-xl border border-[#E7E4DC] bg-white px-2 py-2 focus-within:border-[#C9D3EC] focus-within:ring-2 focus-within:ring-[#DDE4F5]">
          <button
            onClick={() => setPickerOpen(true)}
            disabled={busy}
            aria-label="Attach product photos"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8B887F] transition-colors hover:bg-[#F4F3EF] hover:text-[#1B1A17] disabled:opacity-40"
          >
            <Paperclip className="h-[18px] w-[18px]" />
          </button>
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
            placeholder="Message Blackwell…"
            className="max-h-32 flex-1 resize-none bg-transparent py-1.5 text-sm text-[#1B1A17] placeholder:text-[#A8A498] focus:outline-none"
          />
          <button
            onClick={submit}
            disabled={(!input.trim() && pending.length === 0) || busy}
            aria-label="Send"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B1A17] text-white transition-opacity hover:opacity-90 disabled:opacity-30"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </div>

      {pickerOpen && (
        <PhotoPicker onAdd={(urls) => setPending((p) => [...p, ...urls])} onClose={() => setPickerOpen(false)} />
      )}
    </div>
  )
}

function Dot({ delay = "0ms" }: { delay?: string }) {
  return <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#B8B4A8]" style={{ animationDelay: delay }} />
}
