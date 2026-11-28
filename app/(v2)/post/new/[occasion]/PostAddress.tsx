'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/app/components/v2'
import { DRAFT_EVENT, DRAFT_KEY, cleanDraft, validAge, type Draft } from '@/lib/drafts'
import { DEFAULT_TZ, TIME_PRESETS, deliveryProblem, utcToZoned, validEmail, zonedToUtc } from '@/lib/post'
import { PostWhen } from '../../PostWhen'

// S10 "address the story": to, age, from, loves, where it goes and when.
// Times default to India time (IST). Saved in the browser draft, then the
// photo step (/start) paints the free preview.

const noSubscribe = () => () => {}
function readRaw(): string {
  try {
    return localStorage.getItem(DRAFT_KEY) ?? ''
  } catch {
    return ''
  }
}
const today = () => utcToZoned(new Date(), DEFAULT_TZ).date

const input = 'min-h-12 px-3 border-2 border-ink rounded-[4px] bg-paper-light text-ink text-[17px] w-full'

export function PostAddress({ occasion }: { occasion: { slug: string; title: string } }) {
  const router = useRouter()
  const raw = useSyncExternalStore(noSubscribe, readRaw, () => '')
  const stored = useMemo<Draft | null>(() => {
    try {
      return raw ? cleanDraft(JSON.parse(raw)) : null
    } catch {
      return null
    }
  }, [raw])
  const minDate = useSyncExternalStore(noSubscribe, today, () => '')
  const prev = stored?.post?.occasion === occasion.slug ? stored.post : null
  const [f, setF] = useState({
    name: '',
    age: '',
    from: '',
    loves: '',
    custom: '',
    recipient: '',
    note: '',
    date: '',
    time: TIME_PRESETS[0].value as string,
    timeZone: DEFAULT_TZ as string,
  })
  const [touched, setTouched] = useState(false)
  const [error, setError] = useState('')
  // Before the parent types, show what this browser remembered.
  const v = touched
    ? f
    : {
        ...f,
        name: stored?.name ?? '',
        age: stored?.age ?? '',
        loves: stored?.loves ?? '',
        from: prev?.from ?? '',
        recipient: prev?.recipient ?? '',
        note: prev?.note ?? '',
        custom: prev?.custom ?? '',
      }
  const set = (patch: Partial<typeof f>) => {
    setF({ ...v, ...patch })
    setTouched(true)
    setError('')
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const at = zonedToUtc(v.date, v.time, v.timeZone)
    const problem = !v.name.trim()
      ? 'Who is the story for?'
      : !validAge(v.age)
        ? 'Add an age from 2 to 10.'
        : !v.from.trim()
          ? 'Who is it from?'
          : occasion.slug === 'something-else' && !v.custom.trim()
            ? 'What is the moment?'
            : !validEmail(v.recipient.trim())
              ? 'Add the email it should go to.'
              : deliveryProblem(at)
    if (problem) return setError(problem)
    const draft: Draft = {
      name: v.name.trim(),
      age: v.age,
      loves: v.loves.trim() || 'stories',
      place: stored?.place ?? 'the floating islands',
      lang: stored?.lang ?? 'en',
      helper: null,
      heritage: null,
      post: {
        occasion: occasion.slug,
        from: v.from.trim(),
        note: v.note.trim(),
        custom: v.custom.trim(),
        recipient: v.recipient.trim().toLowerCase(),
        date: v.date,
        time: v.time,
        timeZone: v.timeZone,
      },
    }
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {}
    window.dispatchEvent(new Event(DRAFT_EVENT))
    router.push('/start')
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-[640px] mx-auto px-4 py-6 flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="m-0 font-hand text-xl text-vermilion-strong">{occasion.title} post</p>
        <h1 className="m-0 font-serif text-[34px] leading-tight">Address the story</h1>
      </div>

      <fieldset className="m-0 p-5 border-2 border-ink rounded-[4px] bg-paper-light flex flex-col gap-4 [background-image:repeating-linear-gradient(135deg,var(--color-vermilion)_0_10px,transparent_10px_20px,var(--color-ink)_20px_30px,transparent_30px_40px)] [background-size:100%_6px] [background-repeat:no-repeat]">
        <legend className="sr-only">Who it is for and from</legend>
        <div className="grid gap-4 sm:grid-cols-[1fr_90px]">
          <label className="flex flex-col gap-1 font-bold text-[15px]">
            To
            <input className={input} value={v.name} maxLength={40} autoComplete="off" placeholder="Meera" onChange={(e) => set({ name: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 font-bold text-[15px]">
            Age
            <input className={input} value={v.age} maxLength={2} inputMode="numeric" placeholder="5" onChange={(e) => set({ age: e.target.value.replace(/\D/g, '') })} />
          </label>
        </div>
        <label className="flex flex-col gap-1 font-bold text-[15px]">
          From
          <input className={input} value={v.from} maxLength={40} placeholder="Nani and Nana" onChange={(e) => set({ from: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 font-bold text-[15px]">
          Loves
          <input className={input} value={v.loves} maxLength={60} placeholder="elephants, mangoes" onChange={(e) => set({ loves: e.target.value })} />
        </label>
        {occasion.slug === 'something-else' && (
          <label className="flex flex-col gap-1 font-bold text-[15px]">
            The moment
            <input className={input} value={v.custom} maxLength={120} placeholder="a new puppy called Biscuit" onChange={(e) => set({ custom: e.target.value })} />
          </label>
        )}
        <label className="flex flex-col gap-1 font-bold text-[15px]">
          A note from you <span className="font-normal text-muted">(optional, shown when they open it)</span>
          <textarea className={`${input} py-2 font-hand text-lg`} rows={2} value={v.note} maxLength={300} placeholder="Happy Diwali, little one!" onChange={(e) => set({ note: e.target.value })} />
        </label>
      </fieldset>

      <label className="flex flex-col gap-1 font-bold text-[15px]">
        Deliver to this email
        <input className={input} type="email" value={v.recipient} maxLength={200} autoComplete="email" placeholder="family@example.com" onChange={(e) => set({ recipient: e.target.value })} />
        <span className="font-normal text-sm text-muted">WhatsApp delivery is coming later.</span>
      </label>

      <PostWhen value={v} minDate={minDate} onChange={set} />

      <Button size="lg" type="submit" className="w-full">Write the first pages, free</Button>
      <p className="m-0 text-sm text-muted text-center">Photo used once, deleted in 7 days, with your consent on the next step.</p>
      <p role="status" className="m-0 min-h-6 text-center font-bold text-vermilion-strong">{error}</p>
    </form>
  )
}

