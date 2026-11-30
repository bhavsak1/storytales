import Link from 'next/link'
import { Shell } from '@/app/components/v2'
import { HomeSentence } from '@/app/components/home/HomeSentence'
import { ART_STYLES, REGIONS, type RegionCode } from '@/lib/regions'
import { storyPriceFor } from '@/lib/server/region'
import { site } from '@/lib/site'

// S12 /us and /uk: the home sentence for families abroad, priced in their
// currency. proxy.ts sets the region cookie for these paths, so the preview
// and checkout that follow use the same region.
const COPY: Record<'us' | 'uk', { kicker: string; heading: string; spelling: string }> = {
  us: {
    kicker: 'for families in the United States',
    heading: 'A picture book where your child is the hero.',
    spelling: 'Written in American English',
  },
  uk: {
    kicker: 'for families in the United Kingdom',
    heading: 'A picture book where your child is the hero.',
    spelling: 'Written in British English',
  },
}

export async function RegionLanding({ code }: { code: 'us' | 'uk' }) {
  const region = REGIONS[code as RegionCode]
  const price = await storyPriceFor(code)
  const copy = COPY[code]
  const style = ART_STYLES[region.defaultStyle]

  const productSchema = price && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Personalised storybook',
    description: site.description,
    brand: { '@type': 'Brand', name: site.name },
    offers: {
      '@type': 'Offer',
      price: (price.amountMinor / 100).toFixed(2),
      priceCurrency: price.currency,
      availability: 'https://schema.org/InStock',
      url: `${site.url}/${code}`,
    },
  }

  return (
    <Shell>
      {productSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      )}
      <div className="max-w-[1240px] mx-auto px-4 sm:px-7 pt-2 flex flex-col gap-2">
        <p className="m-0 font-hand text-xl text-vermilion-strong">{copy.kicker}</p>
        <h1 className="m-0 font-serif text-[30px] sm:text-[38px] leading-tight">{copy.heading}</h1>
        <p className="m-0 text-[15px] text-muted" data-testid="region-facts">
          {copy.spelling} · painted in {style.name} · {price ? `${price.label} for the whole book` : 'free 2-page preview'} · paid by card
        </p>
      </div>

      <HomeSentence priceLabel={price?.label ?? null} />

      <section aria-label="More kinds of book" className="max-w-[1240px] mx-auto px-4 sm:px-7 py-12 grid gap-6 md:grid-cols-2">
        <Link href="/heritage" className="no-underline text-ink bg-paper-light rounded-[3px] p-6 flex flex-col gap-1.5 shadow-[8px_8px_0_var(--color-plum)]">
          <p className="m-0 font-hand text-lg text-plum">StoryGennie Heritage</p>
          <h2 className="m-0 font-serif text-[24px] leading-tight">Living far from Nani? Their story in both languages.</h2>
          <p className="m-0 text-sm text-muted">Hindi · Gujarati · Tamil + English, read aloud.</p>
        </Link>
        <Link href="/helpers" className="no-underline text-ink bg-paper-light rounded-[3px] p-6 flex flex-col gap-1.5 shadow-[8px_8px_0_var(--color-green-strong)]">
          <p className="m-0 font-hand text-lg text-green-strong">StoryGennie Helpers</p>
          <h2 className="m-0 font-serif text-[24px] leading-tight">Potty, the dark, a new baby? A story where they figure it out.</h2>
          <p className="m-0 text-sm text-muted">Gentle stories for big moments, with a reward chart.</p>
        </Link>
      </section>
    </Shell>
  )
}

/** hreflang set shared by /, /us and /uk; each page must list all three (and itself). */
export const HOME_LANGUAGES = { 'en-IN': '/', 'en-US': '/us', 'en-GB': '/uk', 'x-default': '/' }

export function regionMetadata(code: 'us' | 'uk') {
  const region = REGIONS[code]
  return {
    title: `Personalised storybooks for families in ${region.inName} · StoryGennie`,
    description: `A picture book where your child is the hero, in ${region.spelling}. Peek at 2 pages free, then keep it in ${region.currency}.`,
    alternates: {
      canonical: `/${code}`,
      languages: HOME_LANGUAGES,
    },
  }
}
