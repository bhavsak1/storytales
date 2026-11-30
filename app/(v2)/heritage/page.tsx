import type { Metadata } from 'next'
import Link from 'next/link'
import { PageFaq, Shell } from '@/app/components/v2'
import { HERITAGE_LANGS, LANGS } from '@/lib/heritage'
import { SCRIPT_CLASS } from '@/app/components/heritage/BilingualLines'
import { getRegion, storyPriceFor } from '@/lib/server/region'

export const metadata: Metadata = {
  title: 'Heritage edition: their story in both languages · StoryGennie',
  description: 'A bilingual picture book for families who live far from Nani: every page in Hindi, Gujarati or Tamil and English, read aloud, with the pronunciation.',
  alternates: { canonical: '/heritage' },
}

// Answers for search and AI assistants. Only facts the site already states.
const FAQ: [string, string][] = [
  ['Which languages can the book be in?', 'Hindi, Gujarati or Tamil, each together with English. More languages, such as Marathi, Telugu, Punjabi and Bengali, are planned.'],
  ['What does a page look like?', 'Each line is shown in the family language’s script, then an English transliteration so you can say it, then the English meaning. You can switch to the family language only or English only.'],
  ['Can it be read aloud?', 'Yes. The reader reads each line aloud in the family language, so you never have to guess a word. A grandparent can also record each page in their own voice.'],
  ['Can I change the words?', 'Yes. You can edit any line before you keep the book.'],
  ['Who is it for?', 'Families who live far from the grandparents, in the US, the UK, Europe or elsewhere, and grandparents in India who want to send a story to grandchildren abroad.'],
  ['Can I see it before paying?', 'Yes. You can read the first 2 pages free.'],
]

// S11 HerHome: for families who live far from the grandparents.
// S12: the price shows in the visitor's region currency ($, £, €), or ₹
// until the owner sets that currency's price. Paid with Razorpay either way.
export default async function HeritagePage() {
  const price = await storyPriceFor(await getRegion())
  return (
    <Shell>
      <div className="max-w-[1240px] mx-auto px-4 sm:px-7 pb-16 flex flex-col gap-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] items-center">
          <div className="flex flex-col gap-4">
            <p className="m-0 font-hand text-xl text-plum">for families who live far from Nani</p>
            <h1 className="m-0 font-serif text-[44px] sm:text-[58px] leading-[1.05]">Their story, in both of their languages.</h1>
            <p className="m-0 text-lg">
              Your child is the hero of a story set between home and India. Every page in your family language and English, read aloud so you never have to guess a word.
            </p>
            <Link href="/heritage/start" className="self-start min-h-14 px-7 inline-flex items-center rounded-[4px] bg-ink text-paper no-underline font-serif text-[22px] shadow-[5px_5px_0_var(--color-plum)]">
              Peek at 2 pages free
            </Link>
            {price && <p className="m-0 text-[15px] text-muted">Keep it for {price.label} · instant, no shipping</p>}
          </div>
          <figure className="m-0 bg-paper-light border-2 border-ink rounded-[4px] p-6 flex flex-col gap-2 shadow-[8px_8px_0_var(--color-plum)]">
            <p lang="hi" className={`m-0 ${SCRIPT_CLASS.hi} text-[26px] leading-[1.6]`}>मीरा ने नानी को वीडियो पर दीया दिखाया।</p>
            <p className="m-0 italic text-muted-warm">Meera ne Nani ko video par diya dikhaya.</p>
            <p className="m-0 font-serif text-[19px]">Meera showed Nani the diya on a video call.</p>
            <figcaption className="text-sm text-muted">An example page</figcaption>
          </figure>
        </div>

        <section aria-labelledby="pick-lang" className="flex flex-col gap-4">
          <h2 id="pick-lang" className="m-0 font-serif text-[30px]">Pick your family language</h2>
          <ul className="m-0 p-0 list-none grid gap-5 grid-cols-1 sm:grid-cols-3">
            {HERITAGE_LANGS.map((l) => (
              <li key={l}>
                <Link href={`/heritage/start?lang=${l}`} className="h-full flex flex-col gap-1 p-5 rounded-[4px] bg-paper-light border-2 border-ink no-underline text-ink">
                  <span lang={l} className={`${SCRIPT_CLASS[l]} text-[30px]`}>{LANGS[l].native}</span>
                  <span className="font-serif text-[22px]">{LANGS[l].name}</span>
                  <span className="text-sm text-muted">{LANGS[l].elders.join(' · ')}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="m-0 text-sm text-muted">More languages later: Marathi, Telugu, Punjabi, Bengali and others.</p>
        </section>
        <p className="m-0 text-sm text-muted">Edit any line before you keep it. A grandparent can record each page in their own voice.</p>
        <PageFaq items={FAQ} />
      </div>
    </Shell>
  )
}
