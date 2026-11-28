import Link from 'next/link'
import type { ReactNode } from 'react'
import { Shell } from './Shell'
import { BACK_PAGES } from './SiteFooter'

// "The back pages" frame (docs/screens/V2Back.html): pill tabs, one paper card.
export function BackPages({ current, children }: { current: string; children: ReactNode }) {
  return (
    <Shell tone="dark">
      <nav aria-label="The back pages" className="max-w-[1240px] mx-auto px-4 sm:px-7 flex flex-wrap gap-2 font-bold text-[15px]">
        {BACK_PAGES.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            aria-current={p.href === current ? 'page' : undefined}
            className={`no-underline px-3.5 py-2.5 min-h-11 inline-flex items-center rounded-full ${
              p.href === current ? 'bg-ink text-paper' : 'border-2 border-ink'
            }`}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      <main className="max-w-[1240px] mx-auto px-4 sm:px-7 pt-6 pb-16">
        <div className="bg-paper rounded-[4px] shadow-[10px_10px_0_rgba(30,42,90,0.12)] p-6 sm:p-12">{children}</div>
        <p className="mt-6 text-center font-hand text-lg text-muted-warm">
          the end · <Link href="/" className="underline">start a new story</Link>
        </p>
      </main>
    </Shell>
  )
}

export function BackHeading({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <>
      <span className="font-hand text-xl text-vermilion-strong">{kicker}</span>
      <h1 className="mt-1 mb-5 font-serif font-normal text-[34px] sm:text-[42px] leading-tight">{children}</h1>
    </>
  )
}

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[68ch] flex flex-col gap-4 text-[17px] leading-relaxed [&_h2]:font-serif [&_h2]:font-normal [&_h2]:text-2xl [&_h2]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_a]:underline [&_a]:font-bold">
      {children}
    </div>
  )
}
