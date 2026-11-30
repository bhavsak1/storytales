import type { Metadata } from 'next'
import Link from 'next/link'
import { PageFaq, Shell } from '@/app/components/v2'
import { getPrices } from '@/lib/server/prices'
import { getRegion, storyPriceFrom } from '@/lib/server/region'
import { getTopics } from '@/lib/server/topics'


export const metadata: Metadata = {
  title: 'Helper books: gentle stories for big moments · StoryGennie',
  description:
    'Personalised picture books for potty training, the dark, a new baby, school and more. Your family’s words, your routine, with a printable reward chart.',
  alternates: { canonical: '/helpers' },
}

// Answers for search and AI assistants. Only facts the site already states.
const FAQ: [string, string][] = [
  ['What is a Helper book?', 'A personalised picture book where your child is the hero and works through one real challenge, such as potty training, the dark or a new baby, one small step per page. It uses your family’s own words, comfort toy and routine.'],
  ['What comes with it?', 'The book, a printable reward chart (A4 or US Letter) and a short page for grown-ups. Read it on a phone, have it read aloud, or print the PDF.'],
  ['What ages are Helper books for?', 'Each topic shows the ages it suits on its card. The writing is pitched for that age: very short sentences for toddlers, a little more for older children.'],
  ['Is it medical advice?', 'No. The stories are calm and encouraging, never shaming or scary, and the grown-ups page is general guidance, not medical advice. If you are worried about your child’s health or development, talk to your doctor.'],
  ['Can I see it before paying?', 'Yes. You can read the first 2 pages free before you decide.'],
]

// S9 HelpHome: "what's hard right now?" and the 8 topics from the topics table.
// OI-05: no expert is named until the owner has one; the line is left out.
export default async function HelpersPage() {
  const [topics, prices] = await Promise.all([getTopics('helper'), getPrices()])
  // S12: in the visitor's region's currency (₹ until that currency has a live price).
  const digital = storyPriceFrom(await getRegion(), prices)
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
          Free 2-page preview · Book + printable reward chart{digital ? ` for ${digital.label}` : ''} · Read it aloud every night
        </p>
        <p className="m-0 text-sm text-muted">Gentle and encouraging, never shaming. General guidance, not medical advice.</p>
        <PageFaq items={FAQ} />
      </div>
    </Shell>
  )
}
