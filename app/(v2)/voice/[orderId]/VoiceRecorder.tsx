'use client'

import { useEffect, useRef, useState } from 'react'
import { BilingualLines } from '@/app/components/heritage/BilingualLines'
import type { HeritageLang } from '@/lib/heritage'

// S11 HerVoice: a grandparent reads each page by private link, on a phone,
// with no app or sign-up. Line by line: record, listen back, next line.
// Pages left out are read by the device's read-aloud voice instead.

type Data = { childName: string; elder: string; lang: HeritageLang; pages: { page: number; script: string; text: string; recorded: boolean }[] }

const MAX_MS = 60_000
const TYPES = ['audio/webm', 'audio/mp4', 'audio/ogg']

function pickType(): string {
  if (typeof MediaRecorder === 'undefined') return ''
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
}

export function VoiceRecorder({ orderId, token }: { orderId: string; token: string }) {
  const [data, setData] = useState<Data | null | 'missing'>(null)
  const [i, setI] = useState(0)
  const [state, setState] = useState<'idle' | 'recording' | 'recorded' | 'saving'>('idle')
  const [clip, setClip] = useState<{ blob: Blob; url: string; ms: number } | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [status, setStatus] = useState('')
  const rec = useRef<MediaRecorder | null>(null)
  const started = useRef(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const q = `t=${encodeURIComponent(token)}`

  useEffect(() => {
    fetch(`/api/voice/${orderId}?${q}`, { cache: 'no-store' })
      .then(async (r) => setData(r.ok ? await r.json() : 'missing'))
      .catch(() => setData('missing'))
  }, [orderId, q])

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current)
    rec.current?.stream.getTracks().forEach((t) => t.stop())
  }, [])

  if (data === null) return <div className="min-h-[60vh]" />
  if (data === 'missing') {
    return (
      <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-4">
        <h1 className="m-0 font-serif text-[32px]">This recording link doesn&apos;t work</h1>
        <p className="m-0">It may be more than 14 days old. Please ask for a new one.</p>
      </div>
    )
  }

  const page = data.pages[i]
  const done = data.pages.filter((p) => p.recorded).length
  const last = i === data.pages.length - 1

  const record = async () => {
    setStatus('')
    const type = pickType()
    if (!type || !navigator.mediaDevices?.getUserMedia) return setStatus('This phone can’t record here. Try Chrome or Safari.')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const r = new MediaRecorder(stream, { mimeType: type })
      const chunks: Blob[] = []
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (timer.current) clearInterval(timer.current)
        const blob = new Blob(chunks, { type })
        setClip({ blob, url: URL.createObjectURL(blob), ms: Date.now() - started.current })
        setState('recorded')
      }
      rec.current = r
      started.current = Date.now()
      setElapsed(0)
      timer.current = setInterval(() => {
        const ms = Date.now() - started.current
        setElapsed(ms)
        if (ms >= MAX_MS && r.state === 'recording') r.stop()
      }, 250)
      r.start()
      setState('recording')
    } catch {
      setStatus('Please allow the microphone, then try again.')
    }
  }

  const stopRec = () => rec.current?.state === 'recording' && rec.current.stop()

  const save = async () => {
    if (!clip) return
    setState('saving')
    const type = clip.blob.type.split(';')[0]
    const res = await fetch(`/api/voice/${orderId}?${q}&page=${page.page}&ms=${clip.ms}`, {
      method: 'POST',
      headers: { 'content-type': type },
      body: clip.blob,
    })
    if (!res.ok) {
      setState('recorded')
      return setStatus('Could not save. Please try again.')
    }
    setData({ ...data, pages: data.pages.map((p, k) => (k === i ? { ...p, recorded: true } : p)) })
    setClip(null)
    setState('idle')
    setStatus(last ? 'All done. Thank you!' : 'Saved.')
    if (!last) setI(i + 1)
  }

  const secs = Math.floor(elapsed / 1000)
  return (
    <div className="max-w-[560px] mx-auto px-4 py-6 flex flex-col gap-5">
      <p className="m-0 text-xs font-bold tracking-[0.12em] uppercase text-green-strong">
        {data.elder}&apos;s voice · page {page.page} of {data.pages.length}
      </p>
      <h1 className="m-0 font-serif text-[30px] leading-tight">Read this line to {data.childName}</h1>
      <p className="m-0 text-sm text-muted">No app or sign-up needed. {done} of {data.pages.length} pages recorded.</p>

      <div className="bg-paper-light border-2 border-ink rounded-[4px] p-5">
        <BilingualLines lang={data.lang} mode="lang" script={page.script} translit="" text={page.text} size="md" />
        <p className="m-0 mt-3 font-serif text-[18px] text-muted">{page.text}</p>
      </div>

      <div className="flex flex-col gap-3 items-center">
        {state === 'recording' ? (
          <button type="button" onClick={stopRec} className="w-24 h-24 rounded-full bg-vermilion-strong text-on-vermilion border-0 font-bold cursor-pointer">
            Stop
            <span className="block text-sm">0:{String(secs).padStart(2, '0')}</span>
          </button>
        ) : (
          <button type="button" onClick={record} disabled={state === 'saving'} className="w-24 h-24 rounded-full bg-ink text-paper border-0 font-bold cursor-pointer disabled:opacity-50">
            {page.recorded || clip ? 'Record again' : 'Record'}
          </button>
        )}
        {state === 'recording' && <p role="status" className="m-0 font-bold">Recording… 0:{String(secs).padStart(2, '0')}</p>}
        {clip && state !== 'recording' && (
          <div className="flex flex-col gap-2 items-center w-full">
            <audio controls src={clip.url} className="w-full" aria-label="Listen back" />
            <button type="button" onClick={save} disabled={state === 'saving'} className="min-h-12 px-6 rounded-[4px] bg-green-strong text-paper border-0 font-bold cursor-pointer">
              {state === 'saving' ? 'Saving…' : last ? 'Save and finish' : 'Save, next line →'}
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center">
        <button type="button" onClick={() => { setClip(null); setState('idle'); setI(Math.max(0, i - 1)) }} disabled={i === 0} className="min-h-11 bg-transparent border-0 underline cursor-pointer disabled:opacity-40">
          ← Previous line
        </button>
        <button type="button" onClick={() => { setClip(null); setState('idle'); setI(Math.min(data.pages.length - 1, i + 1)) }} disabled={last} className="min-h-11 bg-transparent border-0 underline cursor-pointer disabled:opacity-40">
          Skip this page →
        </button>
      </div>
      <p className="m-0 text-sm text-muted">Skip any page and we&apos;ll use the read-aloud voice instead. You can finish later with the same link.</p>
      <p role="status" className="m-0 min-h-6 font-bold">{status}</p>
    </div>
  )
}
