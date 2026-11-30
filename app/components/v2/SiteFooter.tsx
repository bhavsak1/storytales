import Link from 'next/link'
import { site } from '@/lib/site'

export const BACK_PAGES = [
  { label: 'Questions', href: '/questions' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Refunds', href: '/refunds' },
  { label: 'Contact', href: '/contact' },
  { label: 'About', href: '/about' },
]

export function SiteFooter() {
  return (
    <footer className="max-w-[1240px] w-full mx-auto px-4 sm:px-7 pt-9 pb-11 flex flex-wrap justify-between gap-[18px] text-sm text-muted">
      <span>Made in {site.place.split(',')[0]} by a parent. Payments by Razorpay (UPI, cards).</span>
      <nav aria-label="The back pages" className="flex flex-wrap gap-[18px]">
        {BACK_PAGES.map((p) => (
          <Link key={p.href} href={p.href} className="underline underline-offset-2 hover:text-vermilion-strong min-h-6">
            {p.label}
          </Link>
        ))}
        {site.instagram && <a href={site.instagram} className="underline underline-offset-2" rel="noopener">Instagram</a>}
        {site.youtube && <a href={site.youtube} className="underline underline-offset-2" rel="noopener">YouTube</a>}
      </nav>
    </footer>
  )
}
