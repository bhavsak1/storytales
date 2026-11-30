import Link from 'next/link'
import type { ReactNode } from 'react'
import { Wordmark } from './SiteHeader'

// A quiet frame for the making-a-book screens (photo, painting, preview,
// checkout): no menu, so the parent stays on the task, but always a way out:
// the wordmark and "Home" go to the home page, and `back` (when given) goes
// one step back in the flow. Ink screens get the same bar in light colours.
export function FlowFrame({
  children,
  tone = 'paper',
  back,
}: {
  children: ReactNode
  tone?: 'paper' | 'ink'
  back?: { href: string; label: string }
}) {
  const ink = tone === 'ink'
  const link = `min-h-11 inline-flex items-center font-bold text-[15px] no-underline ${ink ? 'text-paper' : 'text-ink'}`
  return (
    <div className={`v2 min-h-screen font-sans ${ink ? 'bg-ink text-paper' : 'bg-paper text-ink'}`}>
      <header className="max-w-[560px] mx-auto px-4 pt-5 flex items-center justify-between gap-3">
        <Wordmark className={ink ? '!text-paper [&>span]:!text-vermilion' : ''} />
        <nav aria-label="Leave this step" className="flex items-center gap-4">
          {back && (
            <Link href={back.href} className={link}>
              <span aria-hidden="true" className="mr-1">←</span>
              {back.label}
            </Link>
          )}
          <Link href="/" className={link}>
            Home
          </Link>
        </nav>
      </header>
      <main id="main">{children}</main>
    </div>
  )
}
