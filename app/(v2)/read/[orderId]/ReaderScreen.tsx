'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Wordmark } from '@/app/components/v2'
import { FamilyButton } from '@/app/components/v2/FamilyButton'
import { wordsOf } from '@/lib/reader'

// S8 reader: one page at a time (picture + words), page turns by button,
// swipe-free arrows or keyboard, and "Read it to <name>" with the browser's
// own voice (Web Speech API). Each word lights up as it is read.

type Page = { page: number; text: string; image: string | null }
type Helper = { chartA4: string; chartLetter: string; grownUps: string[] }
type Book =
  | { state: 'loading' }
  | { state: 'missing' }
  | { state: 'making'; childName: string }
  | { state: 'ready'; childName: string; title: string; dedication: string; pages: Page[]; pdfHref: string | null; isOwner: boolean; helper?: Helper | null }

const noSubscribe = () => () => {}

function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

export function ReaderScreen({ orderId, token }: { orderId: string; token: string | null }) {
  const [book, setBook] = useState<Book>({ state: 'loading' })
  const [i, setI] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const [word, setWord] = useState(-1)
  const speakingRef = useRef(false)
  // Read-aloud needs the browser's speech engine; the server never has one.
  const speech = useSyncExternalStore(noSubscribe, canSpeak, () => false)

  useEffect(() => {
    const q = token ? `?t=${encodeURIComponent(token)}` : ''
    fetch(`/api/read/${orderId}${q}`, { cache: 'no-store' })
      .then(async (r) => (r.ok ? r.json() : { state: 'missing' }))
      .then(setBook)
      .catch(() => setBook({ state: 'missing' }))
  }, [orderId, token])

  const stop = useCallback(() => {
    speakingRef.current = false
    if (canSpeak()) window.speechSynthesis.cancel()
    setSpeaking(false)
    setWord(-1)
  }, [])

  const pages = book.state === 'ready' ? book.pages : []
  const go = useCallback(
    (n: number) => {
      stop()
      setI(Math.max(0, Math.min(pages.length - 1, n)))
    },
    [pages.length, stop]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(i + 1)
      if (e.key === 'ArrowLeft') go(i - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, i])

  useEffect(() => stop, [stop])

  const readRef = useRef<(n: number) => void>(() => {})
  const readPage = useCallback(
    (n: number) => {
      if (!canSpeak() || book.state !== 'ready') return
      const page = book.pages[n]
      const words = wordsOf(page.text)
      const u = new SpeechSynthesisUtterance(page.text)
      u.lang = 'en-IN'
      u.rate = 0.9
      u.onboundary = (e) => {
        if (e.name && e.name !== 'word') return
        const idx = words.findIndex((w, k) => e.charIndex >= w.start && (k === words.length - 1 || e.charIndex < words[k + 1].start))
        setWord(idx)
      }
      u.onend = () => {
        setWord(-1)
        // Carry on to the next page, like reading aloud at bedtime.
        if (speakingRef.current && n < book.pages.length - 1) {
          setI(n + 1)
          readRef.current(n + 1)
        } else {
          speakingRef.current = false
          setSpeaking(false)
        }
      }
      window.speechSynthesis.speak(u)
    },
    [book]
  )
  useEffect(() => {
    readRef.current = readPage
  }, [readPage])

  if (book.state === 'loading') return <Frame><div className="min-h-[60vh]" /></Frame>
  if (book.state === 'missing' || book.state === 'making') {
    return (
      <Frame>
        <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-4">
          <h1 className="m-0 font-serif text-[32px]">
            {book.state === 'making' ? `${book.childName}'s book is still being made` : 'We couldn’t open this book'}
          </h1>
          <p className="m-0 text-[#C9CDE6]">
            {book.state === 'making' ? 'It will be ready here soon.' : 'The link may be wrong or expired. If it’s your book, sign in first.'}
          </p>
          {book.state === 'missing' && (
            <Link href={`/login?next=/read/${orderId}`} className="font-bold text-paper">Sign in</Link>
          )}
        </div>
      </Frame>
    )
  }

  const page = book.pages[i]
  const words = wordsOf(page.text)
  const toggleRead = () => {
    if (speaking) return stop()
    speakingRef.current = true
    setSpeaking(true)
    readPage(i)
  }

  return (
    <Frame title={book.title} actions={
      <>
        {book.pdfHref && (
          <a href={book.pdfHref} className="min-h-11 px-4 inline-flex items-center rounded-full border-2 border-paper/40 text-paper no-underline font-bold">
            PDF
          </a>
        )}
        {book.isOwner && (
          <span className="inline-flex">
            <FamilyButton orderId={orderId} childName={book.childName} dark />
          </span>
        )}
      </>
    }>
      <div className="max-w-[1100px] mx-auto px-4 py-6 flex flex-col gap-6">
        {i === 0 && book.dedication && (
          <p className="m-0 text-center font-hand text-xl text-turmeric">{book.dedication}</p>
        )}
        <div className="flex items-center gap-3 md:gap-6">
          <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className="hidden sm:flex flex-none w-14 h-14 rounded-full border-2 border-paper/40 bg-transparent text-paper cursor-pointer disabled:opacity-30 items-center justify-center">
            <span aria-hidden="true">‹</span>
            <span className="sr-only">Previous page</span>
          </button>
          <article aria-label={`Page ${i + 1} of ${pages.length}`} className="flex-1 grid md:grid-cols-2 bg-paper text-ink rounded-[3px] overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.3)] min-h-[520px]">
            <div className="relative min-h-[280px] bg-green-strong">
              {page.image ? (
                <Image src={page.image} alt={`Picture for page ${i + 1}`} fill sizes="(min-width: 768px) 520px, 100vw" className="object-cover" unoptimized />
              ) : (
                <span aria-hidden="true" className="absolute right-10 top-10 w-[110px] h-[110px] rounded-full bg-turmeric" />
              )}
            </div>
            <div className="relative p-7 md:p-12 flex flex-col">
              <p className="m-0 font-serif text-[22px] md:text-[28px] leading-[1.6]" lang="en">
                {words.map((w, k) => (
                  <span key={k}>
                    <span className={k === word ? 'bg-vermilion-wash rounded-[3px]' : ''} data-reading={k === word ? 'true' : undefined}>
                      {w.word}
                    </span>{' '}
                  </span>
                ))}
              </p>
              <span className="mt-auto self-end font-hand text-muted-warm">{i + 1}</span>
            </div>
          </article>
          <button type="button" onClick={() => go(i + 1)} disabled={i === pages.length - 1} className="hidden sm:flex flex-none w-14 h-14 rounded-full border-2 border-paper/40 bg-transparent text-paper cursor-pointer disabled:opacity-30 items-center justify-center">
            <span aria-hidden="true">›</span>
            <span className="sr-only">Next page</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className="sm:hidden min-h-12 px-4 rounded-full border-2 border-paper/40 bg-transparent text-paper font-bold disabled:opacity-30">
            ‹ <span className="sr-only">Previous page</span>
          </button>
          {speech && (
            <button type="button" onClick={toggleRead} aria-pressed={speaking} className="min-h-14 px-7 rounded-full bg-turmeric text-ink border-0 font-bold text-[17px] cursor-pointer">
              {speaking ? '■ Stop reading' : `▶ Read it to ${book.childName}`}
            </button>
          )}
          <button type="button" onClick={() => go(i + 1)} disabled={i === pages.length - 1} className="sm:hidden min-h-12 px-4 rounded-full border-2 border-paper/40 bg-transparent text-paper font-bold disabled:opacity-30">
            › <span className="sr-only">Next page</span>
          </button>
          <span className="text-sm text-[#C9CDE6]">
            page {i + 1} of {pages.length}
            {speech ? ' · words light up as they’re read' : ''}
          </span>
        </div>

        {book.helper && (
          <section aria-labelledby="grown-ups" className="max-w-[760px] w-full mx-auto bg-paper text-ink rounded-[6px] p-6 flex flex-col gap-3">
            <h2 id="grown-ups" className="m-0 font-serif text-[26px]">For grown-ups</h2>
            <ul className="m-0 pl-5 flex flex-col gap-1.5">
              {book.helper.grownUps.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <p className="m-0 text-sm italic text-muted">General guidance, not medical advice.</p>
            <div className="flex flex-wrap gap-3 items-center">
              <strong>Print the reward chart:</strong>
              <a href={book.helper.chartA4} className="min-h-11 px-4 inline-flex items-center rounded-full border-2 border-ink text-ink no-underline font-bold">A4</a>
              <a href={book.helper.chartLetter} className="min-h-11 px-4 inline-flex items-center rounded-full border-2 border-ink text-ink no-underline font-bold">US Letter</a>
            </div>
          </section>
        )}
      </div>
    </Frame>
  )
}

function Frame({ children, title, actions }: { children: React.ReactNode; title?: string; actions?: React.ReactNode }) {
  return (
    <div className="v2 min-h-screen bg-ink text-paper font-sans">
      <header className="max-w-[1240px] mx-auto px-4 sm:px-7 py-5 flex flex-wrap items-center justify-between gap-4">
        <Wordmark className="!text-paper [&>span]:!text-vermilion" />
        {title && <h1 className="m-0 font-hand font-normal text-xl text-turmeric order-last w-full text-center md:order-none md:w-auto">{title}</h1>}
        <div className="flex gap-2 items-center flex-wrap">{actions}</div>
      </header>
      <main id="main">{children}</main>
    </div>
  )
}
