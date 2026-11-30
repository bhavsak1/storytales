import type { Metadata } from 'next'

// S13 SEO: the v1 colouring-book page still works for anyone with the link,
// but it isn't part of the v2 site, so search engines shouldn't index it.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
}

export default function ColorbookLayout({ children }: { children: React.ReactNode }) {
  return children
}
