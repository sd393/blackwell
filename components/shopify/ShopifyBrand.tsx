// Single, swappable brand mark for the Shopify admin replica. Per the prompt's
// trademark note (§9): for an internal competitive demo a lookalike is fine, but
// if this ever goes public, change PLATFORM_NAME to a clearly-labeled stand-in
// (e.g. "Shopify (replica, for comparison)") and the wordmark updates everywhere.

export const PLATFORM_NAME = "Shopify"

/** Shopify-style shopping-bag logo + wordmark. */
export function ShopifyBrand({ wordmark = true }: { wordmark?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#95BF47]">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="#fff" aria-hidden>
          <path d="M15.3 4.2c-.1 0-.3 0-.4.1l-1 .3c-.4-1.1-1-1.7-1.9-1.7h-.2c-.4-.5-.9-.7-1.4-.7-1.6 0-2.5 2-2.8 3.1l-1.3.4c-.6.2-.6.2-.7.8L4 18.7l8.2 1.5V4.2h-.1Zm-3 1.1-.9.3v-.2c0-.6-.1-1-.2-1.4.5.1.8.7 1.1 1.3Zm-1.9-1.4c.2.2.3.7.3 1.3v.2l-1.7.5c.3-1 .8-1.7 1.4-2Zm-.9-.7c.1 0 .2 0 .3.1-.7.4-1.4 1.3-1.7 3l-1.3.4c.4-1.3 1.2-3.5 2.7-3.5Z" />
          <path d="M15.6 4.3v15.9l3.4-.8s-1.5-9.8-1.5-9.9c0-.1-.1-.2-.2-.2-.1 0-1.3-.1-1.3-.1s-.7-.7-.8-.8l.4-4.1Z" opacity=".7" />
        </svg>
      </span>
      {wordmark && <span className="text-[15px] font-semibold tracking-tight text-white">{PLATFORM_NAME}</span>}
    </div>
  )
}

/** The indigo→violet Sidekick avatar (approximation of Shopify's character). */
export function SidekickAvatar({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5B5BF0] to-[#9333EA] ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" aria-hidden>
        <path
          d="M12 3l1.9 4.1L18 9l-4.1 1.9L12 15l-1.9-4.1L6 9l4.1-1.9L12 3Z"
          fill="#fff"
        />
        <circle cx="17.5" cy="16.5" r="1.6" fill="#fff" opacity=".85" />
      </svg>
    </span>
  )
}
