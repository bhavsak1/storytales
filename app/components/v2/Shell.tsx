import type { ReactNode } from 'react'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'

// The v2 page frame: header, content, footer. `.v2` turns on the v2 focus
// styles from globals.css.
export function Shell({ children, tone = 'paper' }: { children: ReactNode; tone?: 'paper' | 'dark' }) {
  return (
    <div className={`v2 flex flex-col min-h-screen font-sans text-ink ${tone === 'dark' ? 'bg-paper-dark' : 'bg-paper'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 bg-ink text-paper px-4 py-2 rounded-[4px] z-50">
        Skip to content
      </a>
      <SiteHeader />
      <div id="main" className="flex-1">
        {children}
      </div>
      <SiteFooter />
    </div>
  )
}
