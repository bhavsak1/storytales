import type { Metadata } from 'next'
import Link from 'next/link'
import { BackPages, BackHeading, Prose } from '@/app/components/v2/BackPages'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'About StoryGennie · who makes it and how',
  description:
    'StoryGennie is made in Navi Mumbai by a parent. How the personalised storybooks are written and painted, how photos are handled, and who to talk to.',
  alternates: { canonical: '/about' },
}

// Who is behind the site, for parents and for search and AI answers.
// Only facts the site already states elsewhere (questions, privacy, refunds).
const ABOUT_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  url: `${site.url}/about`,
  name: 'About StoryGennie',
  about: { '@id': `${site.url}/#org` },
}

export default function AboutPage() {
  return (
    <BackPages current="/about">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT_SCHEMA).replace(/</g, '\\u003c') }} />
      <BackHeading kicker="the back pages">About StoryGennie</BackHeading>
      <Prose>
        <p>
          StoryGennie makes personalised picture books where your child is the hero. It is made in {site.place} by
          Krunal, a parent, and Krunal reads every message.
        </p>

        <h2>What we make</h2>
        <ul>
          <li>
            <Link href="/">Storybooks</Link> for ages 2 to 10, written around your child’s name, age, what they love and
            where the story happens.
          </li>
          <li>
            <Link href="/post">StoryGennie Post</Link>: a book for a moment, emailed on the date and time you choose.
          </li>
          <li>
            <Link href="/helpers">Helper books</Link>: calm stories for real challenges like potty training or the dark,
            with a reward chart.
          </li>
          <li>
            <Link href="/heritage">Heritage books</Link>: every page in Hindi, Gujarati or Tamil and English.
          </li>
        </ul>
        <p>
          Books are written in Indian, American or British English, for families in India, the{' '}
          <Link href="/us">US</Link>, the <Link href="/uk">UK</Link> and Europe.
        </p>

        <h2>How a book is made</h2>
        <p>
          The story is written with AI for your child’s age, and the pictures are painted with AI in one picture style.
          Stories are checked to be age-appropriate. You read the first 2 pages free, so you can judge the story and the
          likeness before you pay. Every book is a square, print-ready PDF and can be read aloud online.
        </p>
        <p>
          Helper books are written to be calm and encouraging, never shaming or scary, and give general guidance, not
          medical advice. Festival stories are written to be celebratory and respectful.
        </p>

        <h2>Your child’s photo</h2>
        <p>
          A photo is optional, and only a parent or guardian should add one. It is used only to draw the storybook
          character, deleted within 7 days, never sold or shared for advertising, and never used to train AI. Read the{' '}
          <Link href="/privacy">privacy policy</Link>.
        </p>

        <h2>If it’s not right</h2>
        <p>
          If the character doesn’t look like your child, we repaint it free. If it still isn’t right, write to us within
          7 days for a full refund. See the <Link href="/refunds">refund policy</Link>, or{' '}
          <Link href="/contact">talk to a person</Link>.
        </p>
      </Prose>
    </BackPages>
  )
}
