'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { BlankButton, BookCover, Button, FillBlank, WordPicker, useStoryLang } from '@/app/components/v2'
import {
  DRAFT_EVENT,
  DRAFT_ID_KEY,
  DRAFT_KEY,
  EMPTY_DRAFT,
  LOVES,
  PLACES,
  cleanDraft,
  coverTitle,
  validAge,
  type Draft,
} from '@/lib/drafts'

// The home page order form: one sentence with blanks. Every change is kept in
// the browser at once and saved to the server a moment later (no login).

const SAVE_DELAY_MS = 1200

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener(DRAFT_EVENT, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(DRAFT_EVENT, cb)
  }
}
function readRaw(): string {
  try {
    return localStorage.getItem(DRAFT_KEY) ?? ''
  } catch {
    return ''
  }
}

type Picker = 'loves' | 'place' | null

export function HomeSentence({ priceLabel }: { priceLabel: string | null }) {
  const router = useRouter()
  const lang = useStoryLang()
  const storedRaw = useSyncExternalStore(subscribe, readRaw, () => '')
  const stored = useMemo<Draft | null>(() => {
    if (!storedRaw) return null
    try {
      return cleanDraft(JSON.parse(storedRaw))
    } catch {
      return null
    }
  }, [storedRaw])

  const [edits, setEdits] = useState<Draft | null>(null)
  const [picker, setPicker] = useState<Picker>('loves')
  const [hint, setHint] = useState('')
  // The home sentence always makes a storybook, never a Helper book.
  const draft: Draft = { ...(edits ?? stored ?? EMPTY_DRAFT), lang, helper: null, post: null, heritage: null }
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pending = useRef<Draft | null>(null)

  const saveToServer = async (d: Draft) => {
    let id: string | null = null
    try {
      id = localStorage.getItem(DRAFT_ID_KEY)
    } catch {}
    try {
      const res = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id, draft: d }),
        keepalive: true,
      })
      if (res.ok) {
        const json = await res.json()
        if (json.id) localStorage.setItem(DRAFT_ID_KEY, json.id)
      }
    } catch {
      // The browser copy is enough to carry on; the server copy is a bonus.
    }
  }

  const flush = async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = null
    const d = pending.current
    pending.current = null
    if (d) await saveToServer(d)
  }

  const update = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch }
    setEdits(next)
    setHint('')
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(next))
    } catch {}
    window.dispatchEvent(new Event(DRAFT_EVENT))
    pending.current = next
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(flush, SAVE_DELAY_MS)
  }

  // Keep the saved language in step with the header toggle.
  const lastLang = useRef(lang)
  useEffect(() => {
    if (lastLang.current === lang) return
    lastLang.current = lang
    if (!edits && !stored) return
    const next = { ...(edits ?? stored ?? EMPTY_DRAFT), lang }
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(next))
    } catch {}
    pending.current = next
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(flush, SAVE_DELAY_MS)
    // flush only reads refs, so it is safe to leave out of the deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, edits, stored])

  const start = async () => {
    if (!draft.name.trim()) {
      setHint('Add their name first.')
      document.getElementById('home-name')?.focus()
      return
    }
    if (!validAge(draft.age)) {
      setHint('Add an age from 2 to 10.')
      document.getElementById('home-age')?.focus()
      return
    }
    pending.current = draft
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {}
    await flush()
    router.push('/start')
  }

  const title = coverTitle(draft)
  const forName = draft.name.trim() || 'your child'
  const toggle = (p: Exclude<Picker, null>) => setPicker(picker === p ? null : p)

  const cover = <BookCover title={title} forName={forName} />

  return (
    <section aria-labelledby="home-sentence-label" className="max-w-[1240px] mx-auto px-4 sm:px-7 pt-4 pb-14 grid gap-10 lg:grid-cols-[1fr_360px] lg:items-center">
      {/* Phone: the cover comes first, with a note that it follows the typing. */}
      <div className="lg:hidden flex items-start justify-center gap-2">
        <div className="w-[225px] h-[300px] sm:w-[255px] sm:h-[330px]">
          <div className="scale-75 origin-top-left">{cover}</div>
        </div>
        <span className="font-hand text-[15px] text-muted-warm leading-snug max-w-[90px]">updates as you type ↓</span>
      </div>

      <div className="flex flex-col gap-7 min-w-0">
        <p id="home-sentence-label" className="m-0 font-hand text-xl text-muted-warm -rotate-1">
          fill the blanks — that&apos;s the whole order form
        </p>

        <p className="m-0 font-serif text-[30px] sm:text-[44px] lg:text-[54px] leading-[1.35] [text-shadow:var(--shadow-headline)]">
          Once upon a time,{' '}
          <FillBlank
            id="home-name"
            label="Child's name"
            placeholder="their name"
            autoComplete="off"
            maxLength={40}
            value={draft.name}
            onChange={(e) => update({ name: e.target.value })}
            width={`${Math.max(5, draft.name.length + 1)}ch`}
            className="placeholder:text-vermilion/45 max-w-full"
          />
          , age{' '}
          <FillBlank
            id="home-age"
            label="Age (2 to 10)"
            placeholder="5"
            inputMode="numeric"
            maxLength={2}
            value={draft.age}
            onChange={(e) => update({ age: e.target.value.replace(/\D/g, '') })}
            width="1.8em"
            className="text-center placeholder:text-vermilion/45"
          />
          , who loved{' '}
          <BlankButton aria-expanded={picker === 'loves'} aria-controls="home-loves" onClick={() => toggle('loves')}>
            {draft.loves}
            <span className="sr-only"> (change what they love)</span>
          </BlankButton>
          , flew off to{' '}
          <BlankButton aria-expanded={picker === 'place'} aria-controls="home-places" onClick={() => toggle('place')}>
            {draft.place}
            <span className="sr-only"> (change where they go)</span>
          </BlankButton>
          .
        </p>

        <p className="lg:hidden -mt-4 m-0 font-hand text-base text-muted-warm">tap any red word to change it</p>

        <div id="home-loves" hidden={picker !== 'loves'}>
          <WordPicker label="What they love" words={[...LOVES]} selected={[draft.loves]} onChange={(s) => s[0] && update({ loves: s[0] })} />
        </div>
        <div id="home-places" hidden={picker !== 'place'}>
          <WordPicker label="Where they go" words={PLACES.map((p) => p.phrase)} selected={[draft.place]} onChange={(s) => s[0] && update({ place: s[0] })} />
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Button size="lg" onClick={start} aria-describedby="home-hint">
            Paint the first pages, free
          </Button>
          <span className="inline-flex items-center gap-3 font-bold text-sm">
            <span aria-hidden="true" className="w-12 h-12 rounded-full border-2 border-dashed border-ink flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="7" width="18" height="13" rx="2" />
                <circle cx="12" cy="13.5" r="3.5" />
                <path d="M8 7l1.5-3h5L16 7" />
              </svg>
            </span>
            add their photo next
          </span>
        </div>
        <p id="home-hint" role="status" className="m-0 -mt-3 min-h-6 font-bold text-vermilion-strong">
          {hint}
        </p>

        <ol className="m-0 p-0 list-none grid gap-4 sm:grid-cols-3 border-t border-rule pt-5 text-sm text-muted">
          <li>1. Photo is optional, turned into a cartoon, deleted in 7 days.</li>
          <li>
            2. Peek free. {priceLabel ? `Keep the whole book for ${priceLabel}. ` : ''}No sign-up to peek.
          </li>
          <li>3. Download the PDF and read it on any device.</li>
        </ol>
        <p className="m-0 -mt-3 text-sm text-muted">
          Story language: {lang === 'hi' ? <span lang="hi" className="font-devanagari">हिंदी</span> : 'English'} (change it at the top)
        </p>
      </div>

      <div className="hidden lg:flex justify-center">{cover}</div>
    </section>
  )
}
