import { Fragment, type ReactNode } from "react"

// Matches, in priority order: a markdown link [text](url), bold **text**, or a
// bare http(s) URL. Anything not matched is emitted as plain text. Deliberately
// tiny — just enough to render the agent's occasional links/emphasis cleanly in
// a chat bubble without pulling in a full markdown library.
const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|(https?:\/\/[^\s)]+)/g

const linkClass = "font-medium underline underline-offset-2 decoration-current/40 hover:decoration-current"

/** Renders a small subset of markdown (links, bare URLs, bold) as React nodes. */
export function Markdown({ text }: { text: string }) {
  const nodes: ReactNode[] = []
  let last = 0
  let key = 0
  let m: RegExpExecArray | null
  TOKEN.lastIndex = 0

  while ((m = TOKEN.exec(text)) !== null) {
    if (m.index > last) nodes.push(<Fragment key={key++}>{text.slice(last, m.index)}</Fragment>)

    if (m[1] && m[2]) {
      // [label](href)
      nodes.push(
        <a key={key++} href={m[2]} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {m[1]}
        </a>,
      )
    } else if (m[3]) {
      // **bold**
      nodes.push(
        <strong key={key++} className="font-semibold">
          {m[3]}
        </strong>,
      )
    } else if (m[4]) {
      // bare URL — show it without the protocol/trailing slash for readability
      const display = m[4].replace(/^https?:\/\//, "").replace(/\/$/, "")
      nodes.push(
        <a key={key++} href={m[4]} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {display}
        </a>,
      )
    }
    last = m.index + m[0].length
  }

  if (last < text.length) nodes.push(<Fragment key={key++}>{text.slice(last)}</Fragment>)
  return <>{nodes}</>
}
