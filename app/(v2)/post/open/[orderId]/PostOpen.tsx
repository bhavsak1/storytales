'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Envelope, FlowFrame, Stamp } from '@/app/components/v2'

// S10 what the family receives: the envelope, who posted it, the note, then
// "Open it together" in the reader. Needs the private link from the email.

type Opened = { toName: string; fromName: string; note: string; occasion: string; title: string; delivered: string }

export function PostOpen({ orderId, token }: { orderId: string; token: string | null }) {
  const [data, setData] = useState<Opened | null | 'missing'>(null)

  useEffect(() => {
    const q = token ? `?t=${encodeURIComponent(token)}` : ''
    fetch(`/api/posts/${orderId}/open${q}`, { cache: 'no-store' })
      .then(async (r) => setData(r.ok ? await r.json() : 'missing'))
      .catch(() => setData('missing'))
  }, [orderId, token])

  if (data === null) return <FlowFrame tone="ink"><div className="min-h-[60vh]" /></FlowFrame>
  if (data === 'missing') {
    return (
      <FlowFrame>
        <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-4">
          <h1 className="m-0 font-serif text-[32px]">We couldn&apos;t open this post</h1>
          <p className="m-0">The link may be wrong or more than 90 days old. Ask the sender for a new one.</p>
          <Link href="/post" className="font-bold">Send a story by Post</Link>
        </div>
      </FlowFrame>
    )
  }

  const readHref = `/read/${orderId}${token ? `?t=${encodeURIComponent(token)}` : ''}`
  return (
    <FlowFrame tone="ink">
      <div className="max-w-[560px] mx-auto px-4 py-8 flex flex-col gap-6 items-center text-center">
        <p className="m-0 text-xs font-bold tracking-[0.12em] uppercase text-turmeric">delivered · {data.occasion}, {data.delivered}</p>
        <Envelope to={data.toName} from={`from ${data.fromName}`} stamp={<Stamp tone="vermilion" size="sm" />}>
          <p className="m-0 font-serif text-[24px] leading-tight text-ink text-left">{data.title}</p>
          {data.note && <p className="m-0 font-hand text-lg text-muted-warm text-left">“{data.note}”</p>}
        </Envelope>
        <h1 className="m-0 font-serif text-[30px] leading-tight text-paper">{data.fromName} posted you a story</h1>
        <Link href={readHref} className="min-h-14 px-8 inline-flex items-center rounded-[4px] bg-turmeric text-ink no-underline font-serif text-[22px]">
          Open it together
        </Link>
        <p className="m-0 text-sm text-[#C9CDE6]">Read aloud · save the PDF</p>
        <Link href="/post" className="font-bold text-paper">Post a story back to {data.fromName}</Link>
      </div>
    </FlowFrame>
  )
}
