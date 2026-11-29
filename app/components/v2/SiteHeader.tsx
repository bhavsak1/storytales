import Link from 'next/link'
import { LanguageToggle } from './LanguageToggle'
import { RegionSwitcher } from './RegionSwitcher'

// Flavour pages arrive in S9–S11. Until a route exists it shows as "soon"
// instead of a link, so the header never leads to a 404.
const NAV: { label: string; href: string | null }[] = [
  { label: 'Post', href: '/post' },
  { label: 'Helpers', href: '/helpers' },
  { label: 'Heritage', href: '/heritage' },
  { label: 'My books', href: '/books' },
]

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Link href="/" className={`font-serif text-[26px] no-underline text-ink ${className}`} aria-label="StoryGennie home">
      story<span className="text-vermilion-strong">gennie</span>
    </Link>
  )
}

export function SiteHeader() {
  return (
    <header className="max-w-[1240px] w-full mx-auto px-4 sm:px-7 py-[22px] flex flex-wrap justify-between items-center gap-4">
      <Wordmark />
      <nav aria-label="Main" className="flex flex-wrap gap-x-[22px] gap-y-2 items-center font-bold text-[15px]">
        <RegionSwitcher />
        <LanguageToggle />
        {NAV.map((item) =>
          item.href ? (
            <Link key={item.label} href={item.href} className="no-underline hover:text-vermilion-strong min-h-11 inline-flex items-center">
              {item.label}
            </Link>
          ) : (
            <span key={item.label} className="text-muted min-h-11 inline-flex items-center gap-1.5">
              {item.label}
              <span className="font-hand font-normal text-sm text-muted-warm">soon</span>
            </span>
          )
        )}
      </nav>
    </header>
  )
}
