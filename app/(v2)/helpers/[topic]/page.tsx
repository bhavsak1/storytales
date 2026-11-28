import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Shell } from '@/app/components/v2'
import { WEEK, withChild } from '@/lib/helpers'
import { formatPrice } from '@/lib/pricing'
import { site } from '@/lib/site'
import { getPrices } from '@/lib/server/prices'
import { getTopic, getTopics } from '@/lib/server/topics'
import { HelperAsk } from './HelperAsk'

export const revalidate = 3600

export async function generateStaticParams() {
  return (await getTopics('helper')).map((t) => ({ topic: t.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }): Promise<Metadata> {
  const topic = await getTopic((await params).topic)
  if (!topic) return { title: 'Helper books · StoryGennie' }
  return {
    title: `${topic.title} story book for ages ${topic.age_min}–${topic.age_max}, personalised · StoryGennie`,
    description: topic.summary,
    alternates: { canonical: `/helpers/${topic.slug}` },
  }
}

// S9: one page per Helper topic. It is the SEO landing page and the order
// form (HelpAsk) in one: the family's words, comfort, worry and routine.
export default async function HelperTopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic: slug } = await params
  const [topic, prices] = await Promise.all([getTopic(slug), getPrices()])
  if (!topic) notFound()
  const digital = prices.find((p) => p.product === 'storybook_digital' && p.currency === 'INR' && !p.coming_soon)
  const priceLabel = digital ? formatPrice(digital.amount_minor, digital.currency) : null

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${topic.title}: a personalised Helper book`,
    description: topic.summary,
    brand: { '@type': 'Brand', name: site.name },
    url: `${site.url}/helpers/${topic.slug}`,
    ...(digital ? { offers: { '@type': 'Offer', price: (digital.amount_minor / 100).toFixed(2), priceCurrency: digital.currency, availability: 'https://schema.org/InStock' } } : {}),
  }

  return (
    <Shell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <div className="max-w-[1240px] mx-auto px-4 sm:px-7 pb-16 flex flex-col gap-12">
        <nav aria-label="Breadcrumb" className="text-sm">
          <Link href="/helpers" className="font-bold">Helper books</Link> <span aria-hidden="true">›</span> {topic.title}
        </nav>

        <HelperAsk topic={topic} priceLabel={priceLabel} />

        <section aria-labelledby="whats-in" className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 id="whats-in" className="m-0 font-serif text-[32px]">
              A {topic.title.toLowerCase()} story, ages {topic.age_min}–{topic.age_max}
            </h2>
            <p className="m-0 text-lg">{topic.summary}</p>
            <ul className="m-0 pl-5 flex flex-col gap-1.5">
              <li>Your child is the hero and works it out, one small step per page.</li>
              <li>Your family&apos;s own words, comfort toy and routine are in the story.</li>
              <li>Calm and encouraging. It ends in a proud, happy moment.</li>
              <li>A printable reward chart (A4 or US Letter) and a page for grown-ups.</li>
              <li>Read it on the phone, aloud, or print the PDF.</li>
            </ul>
          </div>
          <div aria-hidden="true" className="bg-paper-light border-2 border-ink rounded-[4px] p-5 flex flex-col gap-3 shadow-[6px_6px_0_var(--color-turmeric)]">
            <p className="m-0 font-serif text-[24px]">{withChild(topic.extras.chart.title, 'Your child')}</p>
            <p className="m-0 font-hand text-lg text-muted-warm">{topic.extras.chart.subtitle}</p>
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold">
              {WEEK.map((d) => (
                <span key={d} className="flex flex-col gap-1 items-center">
                  {d}
                  <span className="w-full aspect-square border-2 border-ink rounded-[3px] flex items-center justify-center text-turmeric text-xl">☆</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="grown-ups" className="max-w-[760px] flex flex-col gap-3">
          <h2 id="grown-ups" className="m-0 font-serif text-[28px]">For grown-ups</h2>
          <ul className="m-0 pl-5 flex flex-col gap-1.5">
            {topic.extras.grown_ups.map((tip) => (
              <li key={tip}>{withChild(tip, 'your child')}</li>
            ))}
          </ul>
          <p className="m-0 text-sm italic text-muted">General guidance, not medical advice.</p>
        </section>
      </div>
    </Shell>
  )
}
