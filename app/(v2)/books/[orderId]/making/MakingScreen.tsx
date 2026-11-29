'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { FlowFrame, StitchProgress, type StitchStep } from '@/app/components/v2'
import { retryBook } from '@/app/components/useBookStatus'
import { FamilyButton } from '@/app/components/v2/FamilyButton'

// S8 "Stitching the book together": paid, safe to close. Steps come from the
// server (story written, pictures painted, PDF bound). A note for the first
// page can be added while it's made, or after.

type Status = {
  status: string
  childName?: string
  gift?: boolean
  dedication?: string
  steps?: { written: boolean; painted: boolean; bound: boolean }
  post?: { recipient: string; when: string; status: string } | null
}

const POLL_MS = 2000

export function MakingScreen({ orderId }: { orderId: string }) {
  const [s, setS] = useState<Status | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [saved, setSaved] = useState('')
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let stop = false
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      const res = await fetch(`/api/orders/${orderId}/status`, { cache: 'no-store' }).catch(() => null)
      if (stop) return
      if (res && (res.status === 404 || res.status === 401)) return setMissing(true)
      const json = res && res.ok ? ((await res.json()) as Status) : null
      if (json) setS(json)
      if (!json || ['paid', 'generating', 'previewed', 'draft'].includes(json.status)) timer = setTimeout(tick, POLL_MS)
    }
    tick()
    return () => {
      stop = true
      clearTimeout(timer)
    }
  }, [orderId])

  if (missing) {
    return (
      <FlowFrame>
        <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-4">
          <h1 className="m-0 font-serif text-[32px]">We couldn&apos;t find this book</h1>
          <p className="m-0">Sign in with the account you paid with to see it.</p>
          <Link href={`/login?next=/books/${orderId}/making`} className="font-bold">Sign in</Link>
        </div>
      </FlowFrame>
    )
  }
  if (!s) return <FlowFrame><div className="min-h-[60vh]" /></FlowFrame>

  const name = s.childName || 'your child'
  const ready = s.status === 'ready'
  const failed = s.status === 'failed'
  const paid = ['paid', 'generating', 'ready', 'failed'].includes(s.status)
  const st = s.steps ?? { written: false, painted: false, bound: false }
  const state = (done: boolean, prevDone: boolean): StitchStep['state'] => (done ? 'done' : prevDone && !failed ? 'active' : 'todo')
  const steps: StitchStep[] = [
    { label: 'Pages 1–2 from your preview', state: 'done' },
    { label: 'Rest of the story written', state: state(st.written, paid) },
    { label: 'Painting the pictures', state: state(st.painted, st.written) },
    { label: 'Bound into a PDF', state: state(ready || st.bound, st.painted) },
  ]
  const noteValue = note ?? s.dedication ?? ''

  const saveNote = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaved('Saving…')
    const res = await fetch(`/api/orders/${orderId}/note`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ note: noteValue }),
    })
    setSaved(res.ok ? 'Saved. It goes on the first page.' : 'Could not save. Please try again.')
  }

  return (
    <FlowFrame>
      <div className="max-w-[560px] mx-auto px-4 py-6 flex flex-col gap-6">
        <div className="flex gap-5 items-center">
          <span aria-hidden="true" className="relative flex-none w-[86px] h-[112px] bg-ink rounded-[4px_10px_10px_4px] shadow-[6px_6px_0_var(--color-paper-dark)]">
            <span className="absolute left-0 inset-y-0 w-1.5 border-l-[6px] border-dashed border-turmeric" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="m-0 text-xs font-bold tracking-[0.1em] uppercase text-green-strong">
              {paid ? 'Paid · thank you' : 'Waiting for the payment'}
            </p>
            <h1 className="m-0 font-serif text-[30px] leading-tight">
              {ready ? `${name}'s book is ready` : `Stitching ${name}'s book together`}
            </h1>
          </div>
        </div>

        <StitchProgress steps={steps} />

        {failed ? (
          <div className="flex flex-col gap-3">
            <p className="m-0 font-bold text-vermilion-strong">Something went wrong while making the book. You won&apos;t be charged again.</p>
            <button
              type="button"
              onClick={async () => {
                if (await retryBook(orderId)) setS({ ...s, status: 'paid' })
              }}
              className="self-start min-h-12 px-5 rounded-[4px] bg-ink text-paper border-0 font-bold cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : ready ? (
          <Link href={`/read/${orderId}`} className="self-start min-h-14 px-8 inline-flex items-center rounded-[4px] bg-ink text-paper no-underline font-serif text-[22px] shadow-[5px_5px_0_var(--color-vermilion)]">
            Open the book
          </Link>
        ) : (
          <p className="m-0 font-hand text-[22px] leading-snug text-vermilion-strong -rotate-1">
            You can close this. We&apos;ll email you, and it&apos;ll wait in My books.
          </p>
        )}

        {paid && (
          <form onSubmit={saveNote} className="border-2 border-ink rounded-[6px] p-4 flex flex-col gap-3 bg-paper-light">
            <label htmlFor="first-page-note" className="text-[15px]">
              <strong>A note on the first page</strong> <span className="text-muted">(optional{s.gift ? ', it’s a gift' : ''})</span>
            </label>
            <textarea
              id="first-page-note"
              rows={3}
              maxLength={300}
              value={noteValue}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`For ${name}, with love`}
              className="font-hand text-lg p-3 bg-paper border-2 border-dashed border-rule rounded-[3px] resize-y"
            />
            <div className="flex gap-2 flex-wrap">
              <button type="submit" className="flex-1 min-h-12 px-4 rounded-[4px] bg-ink text-paper border-0 font-bold cursor-pointer">
                Save note
              </button>
              <FamilyButton orderId={orderId} childName={name} />
            </div>
            <p role="status" className="m-0 min-h-5 text-sm">{saved}</p>
          </form>
        )}

        {s.post && (
          <div data-testid="post-status" className="border-2 border-dashed border-vermilion-strong rounded-[4px] p-4 flex flex-col gap-2">
            <p className="m-0 font-bold">
              {s.post.status === 'sent'
                ? `Posted to ${s.post.recipient}`
                : s.post.status === 'cancelled'
                  ? 'This post was cancelled. The book stays in My books.'
                  : `We'll post it to ${s.post.recipient} on ${s.post.when}.`}
            </p>
            {['draft', 'scheduled'].includes(s.post.status) && (
              <Link href={`/post/${orderId}/edit`} className="font-bold">Change or cancel the post</Link>
            )}
          </div>
        )}

        <Link href="/books" className="self-center font-bold mt-6">Go to My books</Link>
      </div>
    </FlowFrame>
  )
}
