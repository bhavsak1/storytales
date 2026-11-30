import type { Metadata } from 'next'
import Link from 'next/link'
import { PageFaq, Shell, Stamp } from '@/app/components/v2'
import { getPrices } from '@/lib/server/prices'
import { getRegion, storyPriceFrom } from '@/lib/server/region'
import { getTopics } from '@/lib/server/topics'


export const metadata: Metadata = {
  title: 'StoryGennie Post: a storybook for the moment, delivered on the day',
  description: 'Pick a moment: a birthday, Diwali, the first day of school. We write and paint it with them as the hero and post it on the date and time you choose.',
  alternates: { canonical: '/post' },
}

// Answers for search and AI assistants. Only facts the site already states.
const FAQ: [string, string][] = [
  ['What is StoryGennie Post?', 'A personalised picture book for one moment, such as a birthday, Diwali or the first day of school. Your child is the hero, and the book is emailed to the family on the date and time you choose.'],
  ['Which time zones can I send it in?', 'India, the UK, US East, US West, the UAE, Singapore and Sydney, so it can arrive on the morning of the day wherever the family lives.'],
  ['Can I change it after paying?', 'Yes. You can edit anything until it is posted.'],
  ['What does the family receive?', 'An email with a private link. They open the envelope, read the book together, and can post a story back to you.'],
  ['Can I see it before paying?', 'Yes. You can peek at the first 2 pages free, with no sign-up.'],
]

const TONES = ['vermilion', 'turmeric', 'green', 'plum'] as const

// S10 "what's the moment?": the occasions from the topics table.
export default async function PostPage() {
  const [occasions, prices] = await Promise.all([getTopics('post'), getPrices()])
  // S12: in the visitor's region's currency (₹ until that currency has a live price).
  const digital = storyPriceFrom(await getRegion(), prices)
  return (
    <Shell>
      <div className="max-w-[1240px] mx-auto px-4 sm:px-7 pb-16 flex flex-col gap-8">
        <div className="flex flex-col gap-2 max-w-[760px]">
          <p className="m-0 font-hand text-xl text-vermilion-strong">StoryGennie Post</p>
          <h1 className="m-0 font-serif text-[44px] sm:text-[60px] leading-[1.05]">what&apos;s the moment?</h1>
          <p className="m-0 text-lg">
            A story for the day they&apos;re living through. Pick a moment. We write and paint it with them as the hero, and post it to the family&apos;s email at the date and time you choose.
          </p>
        </div>
        <ul className="m-0 p-0 list-none grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {occasions.map((o, i) => (
            <li key={o.slug}>
              <Link
                href={`/post/new/${o.slug}`}
                className="relative h-full min-h-[150px] flex flex-col justify-end gap-1 p-5 rounded-[3px] bg-paper-light no-underline text-ink overflow-hidden shadow-[6px_6px_0_var(--color-paper-dark)]"
              >
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-14 bg-paper-dark [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                <Stamp tone={TONES[i % TONES.length]} size="sm" className="absolute right-3 top-3" />
                <span className="relative font-serif text-[24px] leading-tight">{o.title}</span>
                <span className="relative text-sm text-muted">{o.tagline}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="m-0 font-hand text-xl text-muted-warm">
          Peek at 2 pages free, no sign-up.{digital ? ` Pay ${digital.label} to seal it.` : ''} Edit anything until it&apos;s posted.
        </p>
        <PageFaq items={FAQ} />
      </div>
    </Shell>
  )
}
