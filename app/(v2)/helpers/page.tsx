import type { Metadata } from 'next'
import Link from 'next/link'
import { Shell } from '@/app/components/v2'
import { formatPrice } from '@/lib/pricing'
import { getPrices } from '@/lib/server/prices'
import { getTopics } from '@/lib/server/topics'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Helper books: gentle stories for big moments · StoryGennie',
  description:
    'Personalised picture books for potty training, the dark, a new baby, school and more. Your family’s words, your routine, with a printable reward chart.',
  alternates: { canonical: '/helpers' },
}

// S9 HelpHome: "what's hard right now?" and the 8 topics from the topics table.
// OI-05: no expert is named until the owner has one; the line is left out.
export default async function HelpersPage() {
  const [topics, prices] = await Promise.all([getTopics('helper'), getPrices()])
  const digital = prices.find((p) => p.product === 'storybook_digital' && p.currency === 'INR' && !p.coming_soon)
  return (
    <Shell>
      <div className="max-w-[1240px] mx-auto px-4 sm:px-7 pb-16 flex flex-col gap-8">
        <div className="flex flex-col gap-2 max-w-[760px]">
          <p className="m-0 font-hand text-xl text-green-strong">StoryGennie Helpers</p>
          <h1 className="m-0 font-serif text-[44px] sm:text-[60px] leading-[1.05]">what&apos;s hard right now?</h1>
          <p className="m-0 text-lg">
            A story where they figure it out themselves. Your words, your routine, their worry. Comes with a reward chart.
          </p>
        </div>

        <ul className="m-0 p-0 list-none grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {topics.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/helpers/${t.slug}`}
                className="h-full min-h-[150px] flex flex-col gap-2 justify-between p-5 rounded-[4px] bg-paper-light border-2 border-ink no-underline text-ink shadow-[6px_6px_0_var(--color-green-strong)] hover:-translate-y-0.5 transition-transform"
              >
                <span className="font-serif text-[26px] leading-tight">{t.title}</span>
                <span className="text-sm text-muted">
                  Ages {t.age_min}–{t.age_max} · {t.tagline}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {!topics.length && <p className="m-0">Helper books are being set up. Please check back soon.</p>}

        <p className="m-0 font-hand text-xl text-muted-warm">
          Free 2-page preview · Book + printable reward chart{digital ? ` for ${formatPrice(digital.amount_minor, digital.currency)}` : ''} · Read it aloud every night
        </p>
        <p className="m-0 text-sm text-muted">Gentle and encouraging, never shaming. General guidance, not medical advice.</p>
      </div>
    </Shell>
  )
}
