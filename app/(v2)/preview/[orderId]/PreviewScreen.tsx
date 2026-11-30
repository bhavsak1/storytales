'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Button, FlowFrame, PageCornerUnlock } from '@/app/components/v2'
import { BilingualLines } from '@/app/components/heritage/BilingualLines'
import type { HeritageLang, HeritageMode } from '@/lib/heritage'
import { trackFunnel } from '@/lib/analytics'

// S7: the painting screen (real progress from the server), then the 2-page
// preview with the page-corner unlock. Works for the guest who made it, or
// for anyone with the emailed 24-hour link (?t=).

type Progress = { stage: string; done: number; total: number; now?: string }
type State =
  | { state: 'loading' }
  | { state: 'writing' | 'painting' | 'failed'; progress: Progress; childName: string }
  | {
      state: 'ready'
      childName: string
      title: string
      pages: { page: number; text: string; script?: string; translit?: string }[]
      illustrations: (string | null)[]
      morePages: number
      priceLabel: string | null
      isOwner: boolean
      helper?: boolean
      familyWords?: string[]
      heritage?: { lang: HeritageLang; mode: HeritageMode; elder: string } | null
    }
  | { state: 'expired' | 'unlocked' | 'missing'; childName?: string }

const POLL_MS = 1500

export function PreviewScreen({ orderId, token }: { orderId: string; token: string | null }) {
  const [data, setData] = useState<State>({ state: 'loading' })
  const [page, setPage] = useState(0)

  useEffect(() => {
    let stop = false
    let timer: ReturnType<typeof setTimeout>
    const load = async () => {
      const q = token ? `?t=${encodeURIComponent(token)}` : ''
      const res = await fetch(`/api/previews/${orderId}${q}`, { cache: 'no-store' }).catch(() => null)
      if (stop) return
      if (!res || res.status === 404) return setData({ state: 'missing' })
      const json = (await res.json()) as State
      setData(json)
      // S13 funnel: the owner (not family with a link) saw their preview.
      if (json.state === 'ready' && json.isOwner) trackFunnel('preview_ready', orderId, { flavour: json.helper ? 'helper' : json.heritage ? 'heritage' : 'story' })
      if (json.state === 'writing' || json.state === 'painting') timer = setTimeout(load, POLL_MS)
    }
    load()
    return () => {
      stop = true
      clearTimeout(timer)
    }
  }, [orderId, token])

  if (data.state === 'loading') return <FlowFrame><div className="min-h-[60vh]" /></FlowFrame>

  if (data.state === 'writing' || data.state === 'painting') {
    return (
      <FlowFrame>
        <Painting orderId={orderId} name={data.childName} progress={data.progress} canEmail={!token} />
      </FlowFrame>
    )
  }

  if (data.state === 'ready') {
    const total = data.pages.length
    const current = data.pages[page]
    const img = data.illustrations[page]
    const last = page === total - 1
    return (
      <FlowFrame tone="ink" back={startAgain(data)}>
        <div className="max-w-[560px] mx-auto px-4 py-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPage(Math.max(0, page - 1))}
              disabled={page === 0}
              className="w-12 h-12 rounded-full border-2 border-paper/40 bg-transparent text-paper cursor-pointer disabled:opacity-40"
            >
              <span aria-hidden="true">‹</span>
              <span className="sr-only">Previous page</span>
            </button>
            <h1 className="m-0 font-hand font-normal text-xl text-turmeric text-center">
              {data.childName}&apos;s book · page {page + 1} of {total + data.morePages}
            </h1>
            <button
              type="button"
              onClick={() => setPage(Math.min(total - 1, page + 1))}
              disabled={last}
              className="w-12 h-12 rounded-full border-2 border-paper/40 bg-transparent text-paper cursor-pointer disabled:opacity-40"
            >
              <span aria-hidden="true">›</span>
              <span className="sr-only">Next page</span>
            </button>
          </div>

          <article className="relative bg-paper text-ink rounded-[3px] overflow-hidden min-h-[640px] flex flex-col">
            <div className="relative h-[330px] bg-green-strong">
              {img ? (
                <Image src={img} alt={`Picture for page ${page + 1}`} fill sizes="560px" className="object-cover" unoptimized />
              ) : (
                <span aria-hidden="true" className="absolute right-8 top-8 w-[90px] h-[90px] rounded-full bg-turmeric" />
              )}
            </div>
            <div className="px-6 pt-6 pb-48 flex flex-col gap-2">
              {data.heritage && current.script ? (
                <>
                  <BilingualLines lang={data.heritage.lang} mode={data.heritage.mode} script={current.script} translit={current.translit ?? ''} text={current.text} size="md" />
                  {data.isOwner && (
                    <EditLines
                      key={`${page}-${current.script}-${current.text}`}
                      orderId={orderId}
                      page={current}
                      onSaved={(p) => setData({ ...data, pages: data.pages.map((x) => (x.page === p.page ? { ...x, ...p } : x)) })}
                    />
                  )}
                </>
              ) : (
                <p className="m-0 font-serif text-[22px] leading-[1.45]">
                  <FamilyWords text={current.text} words={data.familyWords ?? []} />
                </p>
              )}
              {data.helper && !!data.familyWords?.length && hasWord(current.text, data.familyWords) && (
                <p className="m-0 font-hand text-lg text-vermilion-strong">your words, in the story ↑</p>
              )}
            </div>
            {last ? (
              <>
                <span className="absolute left-6 bottom-8 font-hand text-lg text-muted-warm -rotate-2">same story continues ↗</span>
                {data.priceLabel && data.morePages > 0 && (
                  <PageCornerUnlock href={`/checkout/${orderId}`} morePages={data.morePages} price={data.priceLabel} extra={data.helper ? ' + chart' : ''} />
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                className="absolute right-6 bottom-6 font-bold bg-transparent border-0 underline cursor-pointer text-ink min-h-11"
              >
                next page →
              </button>
            )}
          </article>
          <p className="m-0 text-center text-sm text-[#C9CDE6]">
            Turning the page asks for Google or email, then UPI or card via Razorpay (card outside India).
          </p>
        </div>
      </FlowFrame>
    )
  }

  const messages: Record<string, { title: string; body: string; href: string; cta: string }> = {
    failed: {
      title: 'The painting stopped',
      body: 'Something went wrong while painting the first pages. Nothing was charged.',
      href: '/start',
      cta: 'Try again',
    },
    expired: {
      title: 'This preview has expired',
      body: 'Previews are kept for 24 hours. You can paint a new one in a minute.',
      href: '/',
      cta: 'Start again',
    },
    unlocked: {
      title: 'This book is already yours',
      body: 'Find it under My books.',
      href: '/orders',
      cta: 'Open My books',
    },
    missing: {
      title: 'We couldn’t find this preview',
      body: 'The link may be wrong or expired.',
      href: '/',
      cta: 'Start a new story',
    },
  }
  const m = messages[data.state]
  return (
    <FlowFrame>
      <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-4">
        <h1 className="m-0 font-serif text-[32px]">{m.title}</h1>
        <p className="m-0">{m.body}</p>
        <Link href={m.href} className="font-bold">
          {m.cta}
        </Link>
      </div>
    </FlowFrame>
  )
}

/** Where "change the details" goes for this kind of book. */
function startAgain(d: { helper?: boolean; heritage?: unknown; post?: unknown }): { href: string; label: string } {
  if (d.helper) return { href: '/helpers', label: 'Helper books' }
  if (d.heritage) return { href: '/heritage/start', label: 'Change details' }
  if (d.post) return { href: '/post', label: 'Change details' }
  return { href: '/start', label: 'Change details' }
}

function Painting({ orderId, name, progress, canEmail }: { orderId: string; name: string; progress: Progress; canEmail: boolean }) {
  const pct =
    progress.stage === 'writing' ? 10 : Math.round(15 + (85 * progress.done) / Math.max(1, progress.total))
  const now = progress.stage === 'writing' ? 'writing the story…' : progress.now || 'finishing touches…'
  return (
    <div className="max-w-[560px] mx-auto px-4 py-6 flex flex-col gap-5">
      <div aria-hidden="true" className="relative h-[380px] bg-paper-light border-2 border-dashed border-rule overflow-hidden">
        <span className="absolute right-9 top-9 w-[100px] h-[100px] rounded-full bg-turmeric" />
        <span className="absolute -left-2 bottom-16 w-[230px] h-[125px] rounded-t-[50%] bg-vermilion" />
        <span className="absolute left-[140px] bottom-[52px] w-[260px] h-[145px] rounded-t-[50%] border-2 border-green-strong" />
        <span className="absolute inset-x-0 bottom-16 border-t-[3px] border-dashed border-ink" />
      </div>
      <h1 className="m-0 font-serif text-[30px] leading-tight">Painting {name}&apos;s first pages</h1>
      <p className="m-0 -mt-3 font-hand text-xl text-vermilion-strong">now: {now}</p>
      <div>
        <div
          role="progressbar"
          aria-label="Painting progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-3.5 rounded-full bg-paper-dark overflow-hidden"
        >
          <div className="h-full bg-ink rounded-full transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-between mt-2 text-sm text-muted">
          <span>
            {progress.stage === 'writing' ? 'writing the words' : `painted ${progress.done} of ${progress.total} pages`}
          </span>
          <span>2 pages, free</span>
        </div>
      </div>
      {canEmail && <EmailLink orderId={orderId} />}
    </div>
  )
}

function EmailLink({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('Sending…')
    const res = await fetch(`/api/previews/${orderId}/email`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const json = await res.json().catch(() => ({}))
    setStatus(res.ok ? `Sent to ${email}. The link works for 24 hours.` : json.error || 'Could not send. Please try again.')
  }
  return (
    <div className="mt-8 text-center text-[15px] flex flex-col gap-3 items-center">
      <p className="m-0">
        Leaving? We&apos;ll keep the preview for 24 hours.{' '}
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="bg-transparent border-0 p-0 font-bold underline cursor-pointer text-ink">
            Email me the link
          </button>
        )}
      </p>
      {open && (
        <form onSubmit={send} className="flex flex-wrap gap-2 justify-center w-full">
          <label htmlFor="preview-email" className="sr-only">
            Your email
          </label>
          <input
            id="preview-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="min-h-12 flex-1 min-w-[200px] px-3 border-2 border-ink rounded-[4px] bg-paper-light"
          />
          <Button type="submit">Send</Button>
        </form>
      )}
      <p role="status" className="m-0 min-h-5 text-sm">
        {status}
      </p>
    </div>
  )
}

function hasWord(text: string, words: string[]): boolean {
  const t = text.toLowerCase()
  return words.some((w) => t.includes(w.toLowerCase()))
}

/** Underlines the family's own words (Helper books) so parents see them used. */
function FamilyWords({ text, words }: { text: string; words: string[] }) {
  const list = words.filter(Boolean)
  if (!list.length) return <>{text}</>
  const escaped = list.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'gi'))
  return (
    <>
      {parts.map((part, i) =>
        list.some((w) => w.toLowerCase() === part.toLowerCase()) ? (
          <mark key={i} data-family-word="true" className="bg-transparent text-vermilion-strong underline decoration-wavy decoration-2 underline-offset-4">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

type Lines = { page: number; text: string; script?: string; translit?: string }

/** Heritage (S11): "change any word before you pay". */
function EditLines({ orderId, page, onSaved }: { orderId: string; page: Lines; onSaved: (p: Lines) => void }) {
  const [open, setOpen] = useState(false)
  const [v, setV] = useState({ script: page.script ?? '', translit: page.translit ?? '', text: page.text })
  const [note, setNote] = useState('')
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="self-start min-h-11 bg-transparent border-0 underline font-bold cursor-pointer text-ink p-0">
        Edit this page&apos;s words
      </button>
    )
  }
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setNote('Saving…')
    const res = await fetch(`/api/orders/${orderId}/lines`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ page: page.page, ...v }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) return setNote(json.error || 'Could not save. Please try again.')
    onSaved(json.page)
    setOpen(false)
  }
  const field = 'w-full p-2 border-2 border-ink rounded-[4px] bg-paper-light text-ink text-[16px]'
  return (
    <form onSubmit={save} className="flex flex-col gap-2 border-2 border-dashed border-rule rounded-[4px] p-3">
      <label className="flex flex-col gap-1 text-sm font-bold">Family language line<textarea className={field} rows={2} value={v.script} onChange={(e) => setV({ ...v, script: e.target.value })} /></label>
      <label className="flex flex-col gap-1 text-sm font-bold">How to say it<textarea className={field} rows={2} value={v.translit} onChange={(e) => setV({ ...v, translit: e.target.value })} /></label>
      <label className="flex flex-col gap-1 text-sm font-bold">English line<textarea className={field} rows={2} value={v.text} onChange={(e) => setV({ ...v, text: e.target.value })} /></label>
      <div className="flex gap-2">
        <button type="submit" className="min-h-11 px-4 rounded-[4px] bg-ink text-paper border-0 font-bold cursor-pointer">Save words</button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 px-4 bg-transparent border-0 underline cursor-pointer text-ink">Cancel</button>
      </div>
      <p role="status" className="m-0 text-sm">{note}</p>
    </form>
  )
}
