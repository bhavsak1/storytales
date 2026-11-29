import type { Metadata } from 'next'
import Link from 'next/link'
import { BackPages, BackHeading } from '@/app/components/v2/BackPages'
import { ContactLine } from '@/lib/contact'

export const metadata: Metadata = {
  title: 'Questions parents ask · StoryGennie',
  description: 'Photos, ages, timing, languages, printing and gifting: short answers about StoryGennie books.',
}

const QA: [string, string][] = [
  ['Do I have to upload a photo?', 'No. Without one, we draw your child from the words you chose.'],
  ['What ages is it for?', '2 to 10. Little ones get shorter, simpler sentences; older kids get longer adventures.'],
  ['How long does it take?', 'A couple of minutes for the free preview, and a few more for the full book after paying. You can close the page while it is made; we email you when it is ready.'],
  ['Which languages?', 'Books are written in English. Heritage books are bilingual: every page in Hindi, Gujarati or Tamil and English.'],
  ['Can I get a printed book?', 'Not yet. Today every book is a PDF you can read on any device or print at home.'],
  ['Can I send it as a gift?', 'Yes. Add a note for the first page and send the book by WhatsApp or email.'],
]

// S13: the same questions as structured data, for search results.
const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: QA.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
}

export default function QuestionsPage() {
  return (
    <BackPages current="/questions">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA).replace(/</g, '\\u003c') }} />
      <div className="flex flex-wrap gap-14">
        <section className="flex-[1_1_440px] min-w-0 flex flex-col">
          <BackHeading kicker="the back pages">Things parents ask</BackHeading>
          {QA.map(([q, a], i) => (
            <details key={q} open={i === 0} className="border-t border-rule py-3 group">
              <summary className="font-bold text-[17px] cursor-pointer min-h-11 flex items-center">{q}</summary>
              <p className="mt-1 mb-2 text-[16px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </section>

        <div className="flex-[1_1_440px] min-w-0 flex flex-col gap-8">
          <section className="flex flex-col gap-2.5">
            <h2 className="font-serif font-normal text-2xl m-0">Privacy, in plain words</h2>
            <p className="m-0 leading-relaxed">
              Only a parent or guardian should add a photo. It is used to draw the character and deleted within 7
              days. We don&apos;t sell it, share it for advertising, or use it to train AI. Your books stay private
              unless you share them.
            </p>
            <Link href="/privacy" className="font-bold text-[15px] underline">Full privacy policy</Link>
          </section>
          <section className="flex flex-col gap-2.5 p-5 border-[3px] border-double border-ink">
            <h2 className="font-serif font-normal text-2xl m-0">If it&apos;s not right</h2>
            <p className="m-0 leading-relaxed">
              If the character doesn&apos;t look like your child, we&apos;ll repaint it free. If it still isn&apos;t
              right, write to us within 7 days for a full refund.
            </p>
            <Link href="/refunds" className="font-bold text-[15px] underline">Refund &amp; cancellation policy</Link>
          </section>
          <section className="flex flex-col gap-2.5">
            <h2 className="font-serif font-normal text-2xl m-0">The short terms</h2>
            <p className="m-0 leading-relaxed">
              You pay once and keep the book for personal use. Payments are processed by Razorpay. Stories and
              pictures are made with AI and checked to be age-appropriate.
            </p>
            <Link href="/terms" className="font-bold text-[15px] underline">Full terms of use</Link>
          </section>
          <section className="flex flex-col gap-2.5">
            <h2 className="font-serif font-normal text-2xl m-0">Talk to a person</h2>
            <p className="m-0 leading-relaxed">
              Krunal reads every message. <ContactLine />
            </p>
            <Link href="/contact" className="font-bold text-[15px] underline">All the ways to reach us</Link>
          </section>
        </div>
      </div>
    </BackPages>
  )
}
