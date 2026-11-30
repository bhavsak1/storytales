import type { Metadata } from 'next'
import Link from 'next/link'
import { Shell, Stamp } from '@/app/components/v2'
import { HomeSentence } from '@/app/components/home/HomeSentence'
import { HomeShelf } from '@/app/components/home/HomeShelf'
import { HOME_LANGUAGES } from '@/app/components/home/RegionLanding'
import { getPrices } from '@/lib/server/prices'
import { getRegion, storyPriceFrom } from '@/lib/server/region'
import { getShowcase } from '@/lib/server/showcase'
import { site } from '@/lib/site'

// v2 home (S6): the sentence is the order form. Prices come from the
// database, in the visitor's region (S12), so the page renders per request.

// S13 SEO: / is the India page; /us and /uk point back here, so it must list them too.
export const metadata: Metadata = {
  alternates: { canonical: '/', languages: HOME_LANGUAGES },
}

const POST_MOMENTS = [
  { label: 'Birthday', slug: 'birthday', tone: 'vermilion' },
  { label: 'Diwali', slug: 'diwali', tone: 'turmeric' },
  { label: 'First day of school', slug: 'first-day-of-school', tone: 'green' },
  { label: 'New baby sibling', slug: 'new-baby-sibling', tone: 'plum' },
] as const

export default async function HomePage() {
  const [prices, shelf] = await Promise.all([getPrices(), getShowcase()])
  // S12: in the visitor's region's currency (₹ until that currency has a live price).
  const digital = storyPriceFrom(await getRegion(), prices)
  const priceLabel = digital ? digital.label : null

  const productSchema = digital && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Personalised storybook',
    description: site.description,
    brand: { '@type': 'Brand', name: site.name },
    offers: {
      '@type': 'Offer',
      price: String(digital.amountMinor / 100),
      priceCurrency: digital.currency,
      availability: 'https://schema.org/InStock',
      url: `${site.url}/`,
    },
  }

  return (
    <Shell>
      {productSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      )}
      <h1 className="sr-only">StoryGennie: a picture book where your child is the hero</h1>

      <HomeSentence priceLabel={priceLabel} />

      {/* Post band (S10): each moment opens its address form. */}
      <section aria-labelledby="post-heading" className="bg-ink text-paper">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-7 py-14 grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:items-center">
          <div className="flex flex-col gap-5">
            <p className="m-0 font-hand text-xl text-turmeric">StoryGennie Post</p>
            <h2 id="post-heading" className="m-0 font-serif text-[32px] sm:text-[40px] leading-[1.12]">
              A book for the moment, posted on the morning it matters.
            </h2>
            <p className="m-0 text-[#C9CDE6]">Pick a moment. We write and paint it with them as the hero, and post it by email at the date and time you choose.</p>
            <Link href="/post" className="self-start min-h-12 px-5 inline-flex items-center rounded-[4px] bg-turmeric text-ink no-underline font-bold">
              Send a story by Post
            </Link>
          </div>
          <ul className="m-0 p-0 list-none grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {POST_MOMENTS.map((m) => (
              <li key={m.label}>
                <Link href={`/post/new/${m.slug}`} className="relative h-[110px] bg-paper-light text-ink rounded-[3px] p-3 flex items-end overflow-hidden no-underline">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-12 bg-paper-dark [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                <Stamp tone={m.tone} size="sm" className="absolute right-2.5 top-2.5" />
                <span className="relative font-serif text-[17px] leading-tight">{m.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Helpers (S9) and Heritage (S11). */}
      <section aria-label="More kinds of book" className="max-w-[1240px] mx-auto px-4 sm:px-7 py-12 grid gap-6 md:grid-cols-2">
        <Link href="/helpers" className="no-underline text-ink bg-paper-light rounded-[3px] p-6 flex gap-5 items-center shadow-[8px_8px_0_var(--color-green-strong)]">
          <span aria-hidden="true" className="flex-none w-16 h-16 rounded-full bg-green-strong text-paper flex items-center justify-center">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
            </svg>
          </span>
          <div className="flex flex-col gap-1.5">
            <p className="m-0 font-hand text-lg text-green-strong">StoryGennie Helpers</p>
            <h2 className="m-0 font-serif text-[24px] leading-tight">Potty, the dark, a new baby? A story where they figure it out.</h2>
            <p className="m-0 text-sm text-muted">Gentle stories for big moments, with a reward chart.</p>
          </div>
        </Link>
        <Link href="/heritage" className="no-underline text-ink bg-paper-light rounded-[3px] p-6 flex gap-5 items-center shadow-[8px_8px_0_var(--color-plum)]">
          <span aria-hidden="true" className="flex-none w-16 h-16 rounded-full bg-plum text-paper flex items-center justify-center font-serif text-xl">
            <span lang="hi" className="font-devanagari">अ</span>&nbsp;A
          </span>
          <div className="flex flex-col gap-1.5">
            <p className="m-0 font-hand text-lg text-plum">StoryGennie Heritage</p>
            <h2 className="m-0 font-serif text-[24px] leading-tight">Living far from Nani? Their story in both languages.</h2>
            <p className="m-0 text-sm text-muted">Hindi · Gujarati · Tamil + English</p>
          </div>
        </Link>
      </section>

      <section aria-labelledby="shelf-heading" className="bg-paper-dark border-t-8 border-wood">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-7 pt-12">
          <h2 id="shelf-heading" className="m-0 font-serif text-[30px] sm:text-[36px]">
            {shelf.length ? 'Real books, made here. Pull one out.' : 'Their book goes on this shelf.'}
          </h2>
        </div>
        <div className="max-w-[1240px] mx-auto">
          <HomeShelf books={shelf} />
        </div>
      </section>
    </Shell>
  )
}
