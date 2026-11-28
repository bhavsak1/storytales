'use client'

import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button } from '@/app/components/v2'
import { DEFAULT_TZ, utcToZoned } from '@/lib/post'
import { PostWhen } from '../../PostWhen'

// S10 "edit until it's posted": change who it's from, the note, where it
// goes and when, or cancel it. Once it has gone, it can't be changed.

type Post = {
  status: string
  toName: string
  from: string
  note: string
  recipient: string
  date: string
  time: string
  timeZone: string
  editable: boolean
}

const noSubscribe = () => () => {}
const today = () => utcToZoned(new Date(), DEFAULT_TZ).date
const field = 'min-h-12 px-3 border-2 border-ink rounded-[4px] bg-paper-light text-ink text-[17px] w-full'

export function PostEdit({ orderId }: { orderId: string }) {
  const [post, setPost] = useState<Post | null>(null)
  const [missing, setMissing] = useState(false)
  const [edit, setEdit] = useState<Partial<Post>>({})
  const [status, setStatus] = useState('')
  const minDate = useSyncExternalStore(noSubscribe, today, () => '')

  useEffect(() => {
    fetch(`/api/posts/${orderId}`, { cache: 'no-store' })
      .then(async (r) => (r.ok ? setPost(await r.json()) : setMissing(true)))
      .catch(() => setMissing(true))
  }, [orderId])

  if (missing) {
    return (
      <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-4">
        <h1 className="m-0 font-serif text-[32px]">We couldn&apos;t find this post</h1>
        <Link href={`/login?next=/post/${orderId}/edit`} className="font-bold">Sign in</Link>
      </div>
    )
  }
  if (!post) return <div className="min-h-[60vh]" />

  const v = { ...post, ...edit }
  const set = (patch: Partial<Post>) => {
    setEdit({ ...edit, ...patch })
    setStatus('')
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('Saving…')
    const res = await fetch(`/api/posts/${orderId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ toName: v.toName, from: v.from, note: v.note, recipient: v.recipient, date: v.date, time: v.time, timeZone: v.timeZone }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) return setStatus(json.error || 'Could not save. Please try again.')
    setPost(json)
    setEdit({})
    setStatus('Saved. The post will go out with these changes.')
  }

  const cancel = async () => {
    setStatus('Cancelling…')
    const res = await fetch(`/api/posts/${orderId}`, { method: 'DELETE' })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) return setStatus(json.error || 'Could not cancel. Please try again.')
    setPost({ ...post, status: 'cancelled', editable: false })
    setStatus('Cancelled. Nothing will be sent, and the book stays in My books.')
  }

  return (
    <form onSubmit={save} noValidate className="max-w-[640px] mx-auto px-4 py-6 flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="m-0 font-hand text-xl text-vermilion-strong">
          {post.status === 'sent' ? 'Posted' : post.status === 'cancelled' ? 'Cancelled' : 'Not posted yet'}
        </p>
        <h1 className="m-0 font-serif text-[34px] leading-tight">The post for {post.toName}</h1>
      </div>

      <fieldset disabled={!post.editable} className="m-0 p-0 border-0 flex flex-col gap-4 disabled:opacity-60">
        <legend className="sr-only">Post details</legend>
        <label className="flex flex-col gap-1 font-bold text-[15px]">
          To
          <input className={field} value={v.toName} maxLength={40} onChange={(e) => set({ toName: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 font-bold text-[15px]">
          From
          <input className={field} value={v.from} maxLength={40} onChange={(e) => set({ from: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 font-bold text-[15px]">
          A note from you
          <textarea className={`${field} py-2 font-hand text-lg`} rows={2} value={v.note} maxLength={300} onChange={(e) => set({ note: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 font-bold text-[15px]">
          Deliver to this email
          <input className={field} type="email" value={v.recipient} maxLength={200} onChange={(e) => set({ recipient: e.target.value })} />
        </label>
        <PostWhen value={v} minDate={minDate} onChange={set} />
      </fieldset>

      {post.editable && (
        <div className="flex flex-wrap gap-3">
          <Button size="lg" type="submit">Save changes</Button>
          <button type="button" onClick={cancel} className="min-h-12 px-5 rounded-[4px] border-2 border-vermilion-strong text-vermilion-strong bg-transparent font-bold cursor-pointer">
            Cancel the post
          </button>
        </div>
      )}
      <p role="status" className="m-0 min-h-6 font-bold">{status}</p>
      <Link href="/books" className="self-center font-bold">Go to My books</Link>
    </form>
  )
}
