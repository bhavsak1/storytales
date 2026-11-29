'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FillBlank } from '@/app/components/v2'
import { DRAFT_EVENT, DRAFT_KEY, readLocalDraft, validAge, type Draft } from '@/lib/drafts'
import { HERITAGE_LANGS, LANGS, type HeritageLang, type HeritageMode } from '@/lib/heritage'
import { SCRIPT_CLASS } from '@/app/components/heritage/BilingualLines'

// S11 HerAsk: "two homes, one hero". Language, the child, where they live,
// where the grandparent lives, what they love doing together, the moment,
// what the child calls the grandparent, and how each page shows.

const MODES: { id: HeritageMode; label: (l: HeritageLang) => string }[] = [
  { id: 'both', label: () => 'Both' },
  { id: 'lang', label: (l) => `${LANGS[l].native} only` },
  { id: 'en', label: () => 'English only' },
]

const chip = (on: boolean) =>
  `min-h-11 px-4 rounded-full border-2 border-ink font-bold cursor-pointer ${on ? 'bg-ink text-paper' : 'bg-transparent text-ink'}`

export function HeritageAsk({ initialLang }: { initialLang: HeritageLang }) {
  const router = useRouter()
  const [lang, setLang] = useState<HeritageLang>(initialLang)
  const [f, setF] = useState({ name: '', age: '', home: '', elderHome: '', together: '', moment: '', elder: LANGS[initialLang].elders[0], other: '' })
  const [mode, setMode] = useState<HeritageMode>('both')
  const [hint, setHint] = useState('')
  const set = (patch: Partial<typeof f>) => {
    setF({ ...f, ...patch })
    setHint('')
  }
  const pickLang = (l: HeritageLang) => {
    setLang(l)
    if (!LANGS[l].elders.includes(f.elder)) set({ elder: LANGS[l].elders[0] })
  }
  const blank = (id: string, label: string, key: keyof typeof f, placeholder: string, max = 60) => (
    <FillBlank
      id={id}
      label={label}
      placeholder={placeholder}
      autoComplete="off"
      maxLength={max}
      value={f[key]}
      onChange={(e) => set({ [key]: key === 'age' ? e.target.value.replace(/\D/g, '') : e.target.value })}
      width={key === 'age' ? '1.8em' : `${Math.max(placeholder.length, f[key].length, 4) + 1}ch`}
      className={`placeholder:text-vermilion/45 max-w-full ${key === 'age' ? 'text-center' : ''}`}
    />
  )

  const start = () => {
    if (!f.name.trim()) return setHint('Add their name first.')
    if (!validAge(f.age)) return setHint('Add an age from 2 to 10.')
    const elder = f.elder === 'other' ? f.other.trim() : f.elder
    if (!elder) return setHint('What do they call their grandparent?')
    const stored = readLocalDraft()
    const draft: Draft = {
      name: f.name.trim(),
      age: f.age,
      loves: stored?.loves ?? 'stories',
      place: stored?.place ?? 'the floating islands',
      lang: 'en',
      helper: null,
      post: null,
      heritage: { lang, elder, home: f.home.trim(), elderHome: f.elderHome.trim(), together: f.together.trim(), moment: f.moment.trim(), mode },
    }
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {}
    window.dispatchEvent(new Event(DRAFT_EVENT))
    router.push('/start')
  }

  return (
    <section aria-labelledby="her-title" className="max-w-[900px] mx-auto px-4 py-6 flex flex-col gap-6">
      <div role="group" aria-label="Family language" className="flex flex-wrap gap-2">
        {HERITAGE_LANGS.map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => pickLang(l)} className={chip(lang === l)}>
            <span lang={l} className={SCRIPT_CLASS[l]}>{LANGS[l].native}</span> + English
          </button>
        ))}
      </div>
      <h1 id="her-title" className="m-0 font-hand font-normal text-xl text-muted-warm -rotate-1">two homes, one hero</h1>

      <p className="m-0 font-serif text-[24px] sm:text-[34px] leading-[1.55]">
        {blank('her-name', "Child's name", 'name', 'their name', 40)}, age {blank('her-age', 'Age (2 to 10)', 'age', '5', 2)}, lives in{' '}
        {blank('her-home', 'Where they live', 'home', 'New Jersey')}. Their {f.elder === 'other' ? f.other || 'grandparent' : f.elder} lives in{' '}
        {blank('her-elder-home', 'Where the grandparent lives', 'elderHome', 'Ahmedabad')}. They love {blank('her-together', 'What they love doing together', 'together', 'making laddoos', 80)}, and
        this story is about {blank('her-moment', 'What the story is about', 'moment', 'Diwali on a video call', 100)}.
      </p>

      <div className="flex flex-col gap-2">
        <p id="elder-label" className="m-0 text-xs font-bold tracking-[0.1em] uppercase">They call their grandparent</p>
        <div role="group" aria-labelledby="elder-label" className="flex flex-wrap gap-2 items-center">
          {LANGS[lang].elders.map((e) => (
            <button key={e} type="button" aria-pressed={f.elder === e} onClick={() => set({ elder: e })} className={chip(f.elder === e)}>
              {e}
            </button>
          ))}
          <button type="button" aria-pressed={f.elder === 'other'} onClick={() => set({ elder: 'other' })} className={chip(f.elder === 'other')}>
            another word…
          </button>
          {f.elder === 'other' && (
            <label className="flex items-center gap-2">
              <span className="sr-only">Their word for grandparent</span>
              <input value={f.other} maxLength={30} onChange={(e) => set({ other: e.target.value })} className="min-h-11 px-3 border-2 border-ink rounded-[4px] bg-paper-light" placeholder="Ammamma" />
            </label>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p id="mode-label" className="m-0 text-xs font-bold tracking-[0.1em] uppercase">Each page shows</p>
        <div role="group" aria-labelledby="mode-label" className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} className={chip(mode === m.id)}>
              {m.label(lang)}
            </button>
          ))}
        </div>
        <p className="m-0 text-sm text-muted">&quot;Both&quot; adds the pronunciation in English letters under each line.</p>
      </div>

      <div className="flex flex-col gap-2 items-start">
        <Button size="lg" onClick={start}>Paint the first pages, free</Button>
        <p className="m-0 text-sm text-muted">You can edit any line before you keep it.</p>
        <p role="status" className="m-0 min-h-6 font-bold text-vermilion-strong">{hint}</p>
      </div>
    </section>
  )
}
