"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUp, BatteryFull, ChevronLeft, ChevronRight, Paperclip, Signal, Store, Video, Wifi, X } from "lucide-react"
import type { ChatBubble } from "./ChatPanel"
import { Markdown } from "./Markdown"
import { PhotoPicker } from "./PhotoPicker"

/**
 * An iMessage-style phone mockup that "texts" Blackwell. It's a second view of
 * the very same conversation the Dashboard chat drives — the bubbles, typing dots,
 * attachments, and send box all run off the shared messages/busy/onSend.
 * Nothing here is wired to a real SMS provider; the phone chrome is simulated.
 */
export function SmsPanel({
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

  // The index of the last outgoing (user) message — used to anchor the read receipt.
  const lastUserIdx = messages.map((m) => m.role).lastIndexOf("user")

  return (
    <div className="flex justify-center py-2">
      {/* Phone */}
      <div className="relative w-[min(390px,92vw)] rounded-[3rem] bg-black p-[10px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)]">
        {/* Screen */}
        <div className="relative flex h-[760px] max-h-[calc(100vh-9rem)] flex-col overflow-hidden rounded-[2.4rem] bg-white">
          {/* Dynamic island */}
          <div className="pointer-events-none absolute left-1/2 top-2 z-20 h-[26px] w-[100px] -translate-x-1/2 rounded-full bg-black" />

          {/* Status bar */}
          <div className="flex items-center justify-between px-7 pt-3.5 text-[13px] font-semibold text-black">
            <span className="tracking-tight">9:41</span>
            <div className="flex items-center gap-1.5">
              <Signal className="h-[14px] w-[14px]" />
              <Wifi className="h-[15px] w-[15px]" />
              <BatteryFull className="h-[18px] w-[18px]" />
            </div>
          </div>

          {/* Contact header */}
          <div className="relative border-b border-black/5 px-3 pb-2.5 pt-1.5">
            <div className="absolute left-3 top-1/2 flex -translate-y-1/2 items-center text-[#0A84FF]">
              <ChevronLeft className="h-7 w-7" strokeWidth={2.25} />
              <span className="ml-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0A84FF] px-1 text-[11px] font-semibold text-white">
                1
              </span>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0A84FF]">
              <Video className="h-[26px] w-[26px]" strokeWidth={1.75} />
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-gradient-to-b from-[#2C2A24] to-[#1B1A17] shadow-sm">
                <Store className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
              <div className="flex items-center gap-0.5 text-[12px] font-semibold text-black">
                Blackwell
                <ChevronRight className="h-3.5 w-3.5 text-[#B6B6BB]" strokeWidth={2.5} />
              </div>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-1 overflow-y-auto bg-white px-3.5 py-3">
            <div className="pb-2 text-center text-[11px] text-[#8E8E93]">
              <span className="font-semibold">Text Message</span> · Today 9:41 AM
            </div>

            {messages.map((m, i) => {
              const isUser = m.role === "user"
              const isLastUser = isUser && i === lastUserIdx
              const wasRead = isLastUser && i < messages.length - 1 && !busy
              return (
                <div key={m.id}>
                  <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div
                      className={
                        (isUser
                          ? "max-w-[75%] rounded-[20px] rounded-br-[6px] bg-gradient-to-b from-[#36A1FF] to-[#0A84FF] px-3.5 py-2 text-[15px] leading-snug text-white"
                          : "max-w-[78%] rounded-[20px] rounded-bl-[6px] bg-[#E9E9EB] px-3.5 py-2 text-[15px] leading-snug text-black") +
                        " whitespace-pre-wrap"
                      }
                    >
                      {m.images && m.images.length > 0 && (
                        <div className="grid grid-cols-3 gap-1 py-0.5">
                          {m.images.map((src, j) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={j} src={src} alt="Attached product photo" className="aspect-square w-full rounded-md object-cover" />
                          ))}
                        </div>
                      )}
                      {m.content && (isUser ? m.content : <Markdown text={m.content} />)}
                    </div>
                  </div>
                  {(wasRead || (isLastUser && i === messages.length - 1)) && (
                    <div className="pr-1 pt-0.5 text-right text-[11px] font-medium text-[#8E8E93]">
                      {wasRead ? "Read 9:41 AM" : "Delivered"}
                    </div>
                  )}
                </div>
              )
            })}

            {busy && (
              <div className="flex justify-start pt-0.5">
                <div className="flex items-center gap-1 rounded-[20px] rounded-bl-[6px] bg-[#E9E9EB] px-3.5 py-3">
                  <Dot /> <Dot delay="160ms" /> <Dot delay="320ms" />
                </div>
              </div>
            )}
          </div>

          {/* Input bar */}
          <div className="border-t border-black/5 px-3 pb-6 pt-2">
            {pending.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2 px-1">
                {pending.map((src, i) => (
                  <div key={i} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="Attached product photo" className="h-14 w-14 rounded-lg object-cover" />
                    <button
                      onClick={() => setPending((p) => p.filter((_, j) => j !== i))}
                      aria-label="Remove photo"
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPickerOpen(true)}
                disabled={busy}
                aria-label="Attach photos from camera roll"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E9E9EB] text-[#54514A] transition-colors hover:bg-[#DEDEE1] disabled:opacity-40"
              >
                <Paperclip className="h-5 w-5" />
              </button>
              <div className="flex flex-1 items-center gap-2 rounded-full border border-[#D1D1D6] bg-white py-1 pl-4 pr-1">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      submit()
                    }
                  }}
                  placeholder="Text Message"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-black placeholder:text-[#AEAEB2] focus:outline-none"
                />
                <button
                  onClick={submit}
                  disabled={(!input.trim() && pending.length === 0) || busy}
                  aria-label="Send"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0A84FF] text-white transition-opacity disabled:bg-[#C7C7CC]"
                >
                  <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
                </button>
              </div>
            </div>
            {/* Home indicator */}
            <div className="mx-auto mt-3 h-[5px] w-[130px] rounded-full bg-black/80" />
          </div>

          {pickerOpen && (
            <PhotoPicker onAdd={(urls) => setPending((p) => [...p, ...urls])} onClose={() => setPickerOpen(false)} />
          )}
        </div>
      </div>
    </div>
  )
}

function Dot({ delay = "0ms" }: { delay?: string }) {
  return <span className="h-2 w-2 animate-bounce rounded-full bg-[#9A9AA0]" style={{ animationDelay: delay }} />
}
