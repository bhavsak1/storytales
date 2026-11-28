import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import {
  BookCover,
  Button,
  ButtonLink,
  Envelope,
  PageCornerUnlock,
  Postmark,
  Shell,
  SpineShelf,
  Stamp,
  StitchProgress,
} from '@/app/components/v2'
import { SentenceDemo } from './Demo'

export const metadata: Metadata = {
  title: 'Components · StoryGennie design system',
  robots: { index: false, follow: false },
}

const TOKENS: [string, string, string][] = [
  ['Paper', 'bg-paper', '#F4EDE1'],
  ['Paper light', 'bg-paper-light', '#FFFDF8'],
  ['Paper dark', 'bg-paper-dark', '#EADFCB'],
  ['Ink', 'bg-ink', '#1E2A5A'],
  ['Vermilion', 'bg-vermilion', '#E4572E'],
  ['Vermilion strong (AA text)', 'bg-vermilion-strong', '#B83C17'],
  ['Turmeric', 'bg-turmeric', '#F2B134'],
  ['Green', 'bg-green', '#2F7D6D'],
  ['Green strong (AA text)', 'bg-green-strong', '#276A5D'],
  ['Plum', 'bg-plum', '#6B3E72'],
  ['Wood', 'bg-wood', '#8A5A35'],
  ['Muted', 'bg-muted', '#4C4636'],
]

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="border-t border-rule pt-8 flex flex-col gap-4" aria-labelledby={title.replace(/\W+/g, '-')}>
      <h2 id={title.replace(/\W+/g, '-')} className="m-0 font-serif font-normal text-[28px]">{title}</h2>
      {note && <p className="m-0 text-muted max-w-[70ch]">{note}</p>}
      {children}
    </section>
  )
}

// Every v2 component on one page (S5 acceptance). Not linked from the site.
export default function ComponentsPage() {
  return (
    <Shell>
      <main className="max-w-[1240px] mx-auto px-4 sm:px-7 pb-16 flex flex-col gap-10">
        <div>
          <span className="font-hand text-xl text-vermilion-strong">design system</span>
          <h1 className="m-0 font-serif font-normal text-[40px] sm:text-[52px] [text-shadow:var(--shadow-headline)]">
            The printed-book kit
          </h1>
        </div>

        <Block title="Colours" note="Brand vermilion and green stay for large text, shapes and shadows; the strong shades are for small text and filled buttons, so every pair passes WCAG AA.">
          <ul className="m-0 p-0 list-none grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {TOKENS.map(([name, cls, hex]) => (
              <li key={name} className="flex flex-col gap-1.5 text-sm">
                <span className={`h-16 rounded-[4px] border border-rule ${cls}`} />
                <span className="font-bold">{name}</span>
                <code className="text-muted">{hex}</code>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Type">
          <p className="m-0 font-serif text-4xl">Young Serif for headings and book text</p>
          <p className="m-0 text-lg">Atkinson Hyperlegible for the interface and body text.</p>
          <p className="m-0 font-hand text-2xl text-muted-warm -rotate-1">Kalam for handwritten notes</p>
          <p className="m-0 font-devanagari text-2xl" lang="hi">मीरा और उड़ते द्वीप</p>
          <p className="m-0 font-gujarati text-2xl" lang="gu">મીરા અને તરતા ટાપુ</p>
          <p className="m-0 font-tamil text-2xl" lang="ta">மீரா மற்றும் மிதக்கும் தீவுகள்</p>
        </Block>

        <Block title="Buttons" note="4px corners, solid offset shadow, at least 48px tall.">
          <div className="flex flex-wrap gap-6 items-center">
            <ButtonLink href="/components" size="lg">Paint the first pages, free</ButtonLink>
            <Button variant="vermilion">Send a story by Post</Button>
            <Button variant="outline">Save note</Button>
          </div>
        </Block>

        <Block title="Fill-in blank and word picker" note="The sentence is the order form. Tap the red word to change it.">
          <SentenceDemo />
        </Block>

        <Block title="Book cover">
          <div className="flex flex-wrap gap-12 py-4">
            <BookCover title="Meera and the Floating Islands" forName="Meera" />
          </div>
        </Block>

        <Block title="Envelope, stamp and postmark">
          <div className="flex flex-wrap gap-10 items-start">
            <Envelope
              to="Meera, age 5"
              from="with love from Nani"
              stamp={<Stamp>her face</Stamp>}
              postmark={<Postmark date="12 Nov" time="7 am" />}
            >
              <div className="h-[180px] bg-turmeric" aria-hidden="true" />
              <p className="m-0 font-serif text-lg leading-snug">
                On Diwali night, Meera found a tiny elephant on Nani&apos;s rooftop, holding a diya that wouldn&apos;t light.
              </p>
            </Envelope>
            <div className="flex gap-4 items-center">
              <Stamp tone="vermilion" size="sm" />
              <Stamp tone="turmeric" size="sm" />
              <Stamp tone="green" size="sm" />
              <Stamp tone="plum" size="sm" />
              <Postmark date="Diwali" time="7 am" tone="ink" />
            </div>
          </div>
        </Block>

        <Block title="Spine shelf" note="Data-driven; hover or focus pulls a book out.">
          <div className="bg-paper-dark border-t-[10px] border-wood -mx-4 sm:-mx-7">
            <SpineShelf
              placeholderName="Meera"
              books={[
                { title: 'Aarav & the Tiger', href: '/components', tone: 'ink', width: 64, height: 300 },
                { title: 'मीरा और उड़ते द्वीप', href: '/components', tone: 'vermilion', width: 52, height: 260, lang: 'hi' },
                { title: "Kabir's Cricket on Mars", href: '/components', tone: 'green', width: 72, height: 320 },
                { title: 'Anaya colours Diwali', href: '/components', tone: 'turmeric', width: 48, height: 240 },
                { title: 'Ishaan under the Sea', href: '/components', tone: 'plum', width: 60, height: 290 },
              ]}
            />
          </div>
        </Block>

        <Block title="Page-corner unlock">
          <div className="relative w-full max-w-[360px] h-[420px] bg-paper-light border border-rule rounded-[4px] overflow-hidden">
            <div className="h-[200px] bg-green" aria-hidden="true" />
            <p className="m-0 p-5 font-serif text-xl leading-relaxed">
              The tiny elephant flapped its golden wings. &ldquo;Hold on tight, Meera.&rdquo;
            </p>
            <PageCornerUnlock href="/components" morePages={3} price="₹149" />
          </div>
        </Block>

        <Block title="Stitch progress">
          <div className="max-w-sm">
            <StitchProgress
              steps={[
                { label: 'Pages 1–2 from your preview', state: 'done' },
                { label: 'Rest of the story written', state: 'done' },
                { label: 'Painting pages 3–5', state: 'active', note: 'a few minutes' },
                { label: 'Bound into a PDF', state: 'todo' },
              ]}
            />
          </div>
        </Block>
      </main>
    </Shell>
  )
}
