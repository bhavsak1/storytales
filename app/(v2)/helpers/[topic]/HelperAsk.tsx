'use client'

import { useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { Button, FillBlank } from '@/app/components/v2'
import { DRAFT_EVENT, DRAFT_KEY, readLocalDraft, validAge, type Draft } from '@/lib/drafts'
import { ANSWER_MAX, type HelperAnswers, type HelperKey, type PublicTopic } from '@/lib/helpers'

// S9 HelpAsk: "tell it the way your family says it". One sentence with
// blanks, built from the topic's questions in the topics table. The answers
// go into the browser draft and on to the photo step (/start).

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

const LABEL: Record<HelperKey, string> = {
  word: 'The word your family uses',
  comfort: 'Their comfort toy or thing',
  worry: 'The tricky part',
  routine: 'Your routine (optional)',
}

export function HelperAsk({ topic, priceLabel }: { topic: PublicTopic; priceLabel: string | null }) {
  const router = useRouter()
  const raw = useSyncExternalStore(subscribe, readRaw, () => '')
  const stored = raw ? readLocalDraft() : null
  const [edits, setEdits] = useState<{ name?: string; age?: string } & Partial<Record<HelperKey, string>>>({})
  const [hint, setHint] = useState('')

  const prev = stored?.helper?.topic === topic.slug ? stored.helper : null
  const name = edits.name ?? stored?.name ?? ''
  const age = edits.age ?? stored?.age ?? ''
  const answer = (k: HelperKey) => edits[k] ?? prev?.[k] ?? ''
  const set = (patch: typeof edits) => {
    setEdits({ ...edits, ...patch })
    setHint('')
  }
  const who = name.trim() || 'Your child'
  const q = (k: HelperKey) => topic.questions.find((x) => x.key === k)
  const worry = q('worry')

  const blank = (k: HelperKey, quoted = false) => {
    const question = q(k)
    if (!question) return null
    const value = answer(k)
    return (
      <>
        {quoted && '“'}
        <FillBlank
          id={`helper-${k}`}
          label={LABEL[k]}
          placeholder={question.placeholder ?? '…'}
          autoComplete="off"
          maxLength={k === 'routine' ? ANSWER_MAX * 2 : ANSWER_MAX}
          value={value}
          onChange={(e) => set({ [k]: e.target.value })}
          width={`${Math.max((question.placeholder ?? '').length, value.length, 4) + 1}ch`}
          className="placeholder:text-vermilion/45 max-w-full"
        />
        {quoted && '”'}
      </>
    )
  }

  const start = () => {
    if (!name.trim()) {
      setHint('Add their name first.')
      return document.getElementById('helper-name')?.focus()
    }
    if (!validAge(age)) {
      setHint('Add an age from 2 to 10.')
      return document.getElementById('helper-age')?.focus()
    }
    const helper: HelperAnswers = {
      topic: topic.slug,
      word: answer('word').trim(),
      comfort: answer('comfort').trim(),
      worry: answer('worry').trim(),
      routine: answer('routine').trim(),
    }
    const draft: Draft = {
      name: name.trim(),
      age,
      loves: stored?.loves ?? 'elephants',
      place: stored?.place ?? 'the floating islands',
      lang: stored?.lang ?? 'en',
      helper,
      post: null,
      heritage: null,
    }
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {}
    window.dispatchEvent(new Event(DRAFT_EVENT))
    router.push('/start')
  }

  return (
    <section aria-labelledby="helper-title" className="flex flex-col gap-6 max-w-[960px]">
      <div className="flex flex-col gap-1">
        <h1 id="helper-title" className="m-0 font-serif text-[40px] sm:text-[52px] leading-tight">{topic.title}</h1>
        <p className="m-0 font-hand text-xl text-muted-warm -rotate-1">tell it the way your family says it</p>
      </div>

      <p className="m-0 font-serif text-[26px] sm:text-[36px] leading-[1.5]">
        <FillBlank
          id="helper-name"
          label="Child's name"
          placeholder="their name"
          autoComplete="off"
          maxLength={40}
          value={name}
          onChange={(e) => set({ name: e.target.value })}
          width={`${Math.max(9, name.length + 1)}ch`}
          className="placeholder:text-vermilion/45 max-w-full"
        />
        , age{' '}
        <FillBlank
          id="helper-age"
          label="Age (2 to 10)"
          placeholder={String(topic.age_min + 1)}
          inputMode="numeric"
          maxLength={2}
          value={age}
          onChange={(e) => set({ age: e.target.value.replace(/\D/g, '') })}
          width="1.8em"
          className="text-center placeholder:text-vermilion/45"
        />
        , {topic.ask_phrase}.{' '}
        {q('word') && (
          <>
            {q('word')!.lead} {blank('word', true)}.{' '}
          </>
        )}
        {q('comfort') && (
          <>
            {who} {q('comfort')!.lead} {blank('comfort')}.{' '}
          </>
        )}
        {worry && (
          <>
            {worry.lead} {blank('worry')}.{' '}
          </>
        )}
        {q('routine') && (
          <span className="block text-[20px] sm:text-[26px] text-muted mt-2">
            {q('routine')!.lead} {blank('routine')}.
          </span>
        )}
      </p>

      {!!worry?.chips?.length && (
        <div className="flex flex-col gap-2">
          <p id="worry-chips" className="m-0 text-xs font-bold tracking-[0.1em] uppercase">The tricky part (tap one or write your own)</p>
          <div role="group" aria-labelledby="worry-chips" className="flex flex-wrap gap-2">
            {worry.chips.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={answer('worry') === c}
                onClick={() => set({ worry: c })}
                className={`min-h-11 px-4 rounded-full border-2 border-ink font-bold cursor-pointer ${answer('worry') === c ? 'bg-ink text-paper' : 'bg-transparent text-ink'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="m-0 text-sm text-muted">Gentle and encouraging, never shaming. Ages {topic.age_min}–{topic.age_max}.</p>
      <div className="flex flex-col gap-2 items-start">
        <Button size="lg" onClick={start}>
          Paint the first pages, free
        </Button>
        <p className="m-0 text-sm text-muted">
          Add a photo on the next step (optional){priceLabel ? `. Book + reward chart ${priceLabel} if you keep it.` : '.'}
        </p>
        <p role="status" className="m-0 min-h-6 font-bold text-vermilion-strong">{hint}</p>
      </div>
    </section>
  )
}
