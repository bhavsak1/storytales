import type { Metadata, Viewport } from 'next'
import './fonts'
import './globals.css'
import { RegionAnalytics } from '@/app/components/RegionAnalytics'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: 'StoryGennie · Personalised storybooks where your child is the hero',
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: 'website',
    siteName: site.name,
    title: 'StoryGennie · Personalised storybooks where your child is the hero',
    description: site.description,
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image' },
}

// S13: who we are, for search engines. Only facts the site already states.
const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${site.url}/#org`,
      name: site.name,
      url: site.url,
      description: site.description,
      logo: `${site.url}/opengraph-image`,
      address: { '@type': 'PostalAddress', addressLocality: 'Navi Mumbai', addressRegion: 'Maharashtra', addressCountry: 'IN' },
      areaServed: ['IN', 'US', 'GB', 'EU'],
      ...(site.contactEmail ? { email: site.contactEmail } : {}),
      sameAs: [site.instagram, site.youtube].filter(Boolean),
      ...(site.contactEmail ? { contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: site.contactEmail, availableLanguage: ['en'] } } : {}),
    },
    { '@type': 'WebSite', '@id': `${site.url}/#website`, name: site.name, url: site.url, publisher: { '@id': `${site.url}/#org` } },
  ],
}

export const viewport: Viewport = {
  themeColor: '#1E2A5A',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased scroll-smooth" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_SCHEMA).replace(/</g, '\\u003c') }} />
        {children}
        {process.env.NEXT_PUBLIC_GA_ID && <RegionAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />}
      </body>
    </html>
  )
}
