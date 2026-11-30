'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Wordmark } from '@/app/components/v2'
import { FamilyButton } from '@/app/components/v2/FamilyButton'
import { pullQuote, wordsOf } from '@/lib/reader'
import { BilingualLines, SCRIPT_CLASS, type ReadingLine } from '@/app/components/heritage/BilingualLines'
import { LANGS, wordAt, wordsOnPage, type GlossaryWord, type HeritageLang, type HeritageMode } from '@/lib/heritage'

// S8 reader: one page at a time (picture + words), page turns by button,
// swipe-free arrows or keyboard, and "Read it to <name>" with the browser's
// own voice (Web Speech API). Each word lights up as it is read.

type Page = { page: number; text: string; image: string | null; script?: string; translit?: string }
type Heritage = {
  lang: HeritageLang
  mode: HeritageMode
  elder: string
  glossary: GlossaryWord[]
  voices: Record<number, { url: string; durationMs: number }>
}
type Helper = { chartA4: string; chartLetter: string; grownUps: string[] }
type Book =
  | { state: 'loading' }
  | { state: 'missing' }
  | { state: 'making'; childName: string }
  | { state: 'ready'; childName: string; title: string; dedication: string; pages: Page[]; pdfHref: string | null; isOwner: boolean; helper?: Helper | null; heritage?: Heritage | null }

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
  // Heritage (S11): which line is read aloud, how fast, and the recorded voice.
  const [readLine, setReadLine] = useState<ReadingLine>('script')
  const [rate, setRate] = useState(1)
  const audioRef = useRef<HTMLAudioElement | null>(null)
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
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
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
      if (book.state !== 'ready') return
      const page = book.pages[n]
      const her = book.heritage
      const useScript = !!her && !!page.script && readLine === 'script' && her.mode !== 'en'
      const line = useScript ? page.script! : page.text
      const words = wordsOf(line)
      const next = () => {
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
      // A grandparent's recording for this page, if there is one.
      const voice = useScript ? her?.voices[page.page] : undefined
      if (voice) {
        const audio = new Audio(voice.url)
        audio.playbackRate = rate
        audioRef.current = audio
        audio.ontimeupdate = () => {
          const ms = audio.currentTime * 1000
          const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 : voice.durationMs
          setWord(wordAt(words.map((w) => w.word), ms, total))
        }
        audio.onended = next
        audio.play().catch(() => next())
        return
      }
      if (!canSpeak()) return
      const u = new SpeechSynthesisUtterance(line)
      u.lang = useScript && her ? LANGS[her.lang].voice : 'en-IN'
      u.rate = rate * 0.9
      u.onboundary = (e) => {
        if (e.name && e.name !== 'word') return
        const idx = words.findIndex((w, k) => e.charIndex >= w.start && (k === words.length - 1 || e.charIndex < words[k + 1].start))
        setWord(idx)
      }
      u.onend = next
      window.speechSynthesis.speak(u)
    },
    [book, readLine, rate]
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
  const her = book.heritage ?? null
  const hasVoice = !!her && !!her.voices[page.page]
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
        {book.isOwner && book.heritage && <VoiceLinkButton orderId={orderId} elder={book.heritage.elder} />}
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
          <article aria-label={`Page ${i + 1} of ${pages.length}`} className="flex-1 grid items-start md:grid-cols-2 bg-paper text-ink rounded-[3px] overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.3)]">
            {page.image ? (
              <div className="relative w-full aspect-square bg-green-strong">
                <Image src={page.image} alt={`Picture for page ${i + 1}`} fill sizes="(min-width: 768px) 520px, 100vw" className="object-cover" unoptimized />
              </div>
            ) : (
              // No picture on this page: a quiet left page with a line from the story.
              <div
                aria-hidden="true"
                className="hidden md:flex relative w-full aspect-square items-center justify-center p-10 bg-[#FFF8EC] bg-[radial-gradient(#F4C896_1.2px,transparent_1.2px)] [background-size:22px_22px]"
              >
                <p className="m-0 max-w-[85%] bg-[#FFF8EC] rounded-[10px] px-6 py-5 text-center font-serif italic text-[20px] lg:text-[22px] leading-[1.5] text-muted-warm">
                  “{pullQuote(page.text)}”
                </p>
              </div>
            )}
            <FitPage
              square
              fitKey={`${i}:${readLine}`}
              number={i + 1}
              className="md:aspect-square md:shadow-[inset_14px_0_18px_-14px_rgba(0,0,0,0.25)]"
            >
              {her && page.script ? (
                <div className="flex flex-col gap-4">
                  <BilingualLines
                    lang={her.lang}
                    mode={her.mode}
                    script={page.script}
                    translit={page.translit ?? ''}
                    text={page.text}
                    reading={word >= 0 ? { line: her.mode === 'en' ? 'text' : readLine, word } : null}
                  />
                  {her.mode !== 'en' && wordsOnPage(page.script, her.glossary).length > 0 && (
                    <p className="m-0 text-sm text-muted border-t border-dashed border-rule pt-2">
                      {wordsOnPage(page.script, her.glossary).map((g) => (
                        <span key={g.word} className="mr-3 inline-block">
                          <span lang={her.lang} className={SCRIPT_CLASS[her.lang]}>{g.word}</span> · {g.translit} · {g.english}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              ) : (
                <p className="m-0 font-serif text-[20px] md:text-[22px] lg:text-[24px] leading-[1.55]" lang="en">
                  {words.map((w, k) => (
                    <span key={k}>
                      <span className={k === word ? 'bg-vermilion-wash rounded-[3px]' : ''} data-reading={k === word ? 'true' : undefined}>
                        {w.word}
                      </span>{' '}
                    </span>
                  ))}
                </p>
              )}
            </FitPage>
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
          {(speech || hasVoice) && (
            <button type="button" onClick={toggleRead} aria-pressed={speaking} className="min-h-14 px-7 rounded-full bg-turmeric text-ink border-0 font-bold text-[17px] cursor-pointer">
              {speaking
                ? '■ Stop reading'
                : her && hasVoice && readLine === 'script'
                  ? `▶ Read in ${her.elder}'s voice`
                  : `▶ Read it to ${book.childName}`}
            </button>
          )}
          {her && her.mode === 'both' && (
            <div role="group" aria-label="Read aloud in" className="flex gap-1">
              {(['script', 'text'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={readLine === l}
                  onClick={() => {
                    stop()
                    setReadLine(l)
                  }}
                  className={`min-h-11 px-3 rounded-full border-2 border-paper/40 font-bold cursor-pointer ${readLine === l ? 'bg-paper text-ink' : 'bg-transparent text-paper'}`}
                >
                  {l === 'script' ? LANGS[her.lang].name : 'English'}
                </button>
              ))}
            </div>
          )}
          {her && (
            <button
              type="button"
              aria-pressed={rate === 0.75}
              onClick={() => {
                stop()
                setRate(rate === 0.75 ? 1 : 0.75)
              }}
              className={`min-h-11 px-3 rounded-full border-2 border-paper/40 font-bold cursor-pointer ${rate === 0.75 ? 'bg-paper text-ink' : 'bg-transparent text-paper'}`}
            >
              0.75×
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

/**
 * The words' side of a spread. On wide screens it is a square the same size
 * as the picture, and the words shrink (never grow) until the whole page fits.
 */
function FitPage({
  children,
  square,
  fitKey,
  number,
  className,
}: {
  children: React.ReactNode
  square: boolean
  fitKey: string
  number: number
  className: string
}) {
  const areaRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const area = areaRef.current
    const text = textRef.current
    if (!area || !text) return
    const apply = (k: number) => {
      text.style.width = `${100 / k}%`
      text.style.transform = k < 1 ? `scale(${k})` : ''
    }
    const fit = () => {
      apply(1)
      if (!square || !window.matchMedia('(min-width: 768px)').matches) return setScale(1)
      const room = area.clientHeight
      if (text.getBoundingClientRect().height <= room) return setScale(1)
      // Largest scale (at most 1) at which every word fits in the square.
      let lo = 0.4
      let hi = 1
      for (let n = 0; n < 8; n++) {
        const mid = (lo + hi) / 2
        apply(mid)
        if (text.getBoundingClientRect().height <= room) lo = mid
        else hi = mid
      }
      apply(lo)
      setScale(lo)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(area)
    return () => ro.disconnect()
  }, [square, fitKey])

  return (
    <div className={`relative p-6 md:p-10 flex flex-col overflow-hidden ${className}`}>
      <div ref={areaRef} className={`relative flex-1 min-h-0 flex flex-col ${scale < 1 ? 'justify-start' : 'justify-center'}`}>
        <div ref={textRef} className="origin-top-left" data-scale={scale}>
          {children}
        </div>
      </div>
      <span className="pt-2 self-end font-hand text-muted-warm">{number}</span>
    </div>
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

/** Heritage (S11): a link for the grandparent to record each page. */
function VoiceLinkButton({ orderId, elder }: { orderId: string; elder: string }) {
  const [link, setLink] = useState('')
  const [note, setNote] = useState('')
  const make = async () => {
    const res = await fetch(`/api/orders/${orderId}/voice-link`, { method: 'POST' })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.url) return setNote('Could not make the link. Please try again.')
    setLink(json.url)
    const text = `Please read this storybook in your voice, one page at a time: ${json.url}`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Record the story', text, url: json.url })
        return
      } catch {}
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" onClick={make} className="min-h-11 px-4 rounded-full border-2 border-paper/40 bg-transparent text-paper font-bold cursor-pointer">
        Ask {elder} to record
      </button>
      {(link || note) && (
        <span role="status" className="text-xs break-all max-w-[280px]">
          {note || <>Recording link (14 days): <a href={link} className="text-paper">{link}</a></>}
        </span>
      )}
    </span>
  )
}
