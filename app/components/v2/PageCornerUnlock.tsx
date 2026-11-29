import Link from 'next/link'

// The folded page corner on the preview: "turn the page" to unlock the rest.
// The link itself is the vermilion triangle, so its text sits on its own
// background (good contrast, and readable by accessibility checkers).
export function PageCornerUnlock({
  href,
  morePages,
  price,
  extra = '',
}: {
  href: string
  morePages: number
  price: string
  /** e.g. " + chart" for Helper books. */
  extra?: string
}) {
  return (
    <Link
      href={href}
      data-component="page-corner"
      className="absolute right-0 bottom-0 block w-[190px] h-[190px] no-underline bg-vermilion-strong text-on-vermilion [clip-path:polygon(100%_0,100%_100%,0_100%)] group"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-paper-dark [clip-path:polygon(0_0,100%_0,0_100%)] shadow-[-6px_-6px_14px_rgba(0,0,0,0.12)] transition-transform origin-top-left group-hover:scale-95"
      />
      <span className="absolute right-3.5 bottom-4 text-right flex flex-col gap-0.5">
        <span className="text-[13px] font-bold">{morePages} more pages{extra}</span>
        <span className="font-serif text-[22px]">{price}</span>
        <span className="text-[13px] font-bold">turn the page →</span>
      </span>
    </Link>
  )
}
