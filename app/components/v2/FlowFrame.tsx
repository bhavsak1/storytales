import type { ReactNode } from 'react'
import { Wordmark } from './SiteHeader'

// A quiet frame for the making-a-book screens (photo, painting, preview):
// just the wordmark, no menu, so the parent stays on the task. The preview
// reader brings its own top bar on ink (`tone="ink"`).
export function FlowFrame({ children, tone = 'paper' }: { children: ReactNode; tone?: 'paper' | 'ink' }) {
  return (
    <div className={`v2 min-h-screen font-sans ${tone === 'ink' ? 'bg-ink text-paper' : 'bg-paper text-ink'}`}>
      {tone === 'paper' && (
        <header className="max-w-[560px] mx-auto px-4 pt-6">
          <Wordmark />
        </header>
      )}
      <main id="main">{children}</main>
    </div>
  )
}
