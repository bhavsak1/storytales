import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getStoryForOrder } from '@/lib/server/books'
import { verifyLink } from '@/lib/server/preview-link'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'
import { recordedPages, saveVoice, VOICE_MAX_BYTES, VOICE_TYPES } from '@/lib/server/voices'
import type { HeritagePage } from '@/lib/heritage'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function load(request: Request, orderId: string) {
  if (!UUID.test(orderId) || !verifyLink('voice', orderId, new URL(request.url).searchParams.get('t'))) return null
  const { data: order } = await getAdminClient()
    .from('orders')
    .select('id, user_id, child_name, status, flavour, details')
    .eq('id', orderId)
    .maybeSingle()
  if (!order || order.flavour !== 'heritage' || order.status !== 'ready' || !order.user_id) return null
  const story = await getStoryForOrder(order.id)
  return story ? { order, story } : null
}

// S11 grandparent recording, by private link: GET the lines to read,
// POST one page's audio (?page=N&ms=duration, body is the audio).
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const r = await load(request, (await ctx.params).orderId)
  if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const heritage = r.order.details?.heritage ?? {}
  const done = await recordedPages(r.order.id)
  return NextResponse.json({
    childName: r.order.child_name,
    elder: heritage.elder ?? '',
    lang: heritage.lang ?? 'hi',
    pages: (r.story.pages_json as HeritagePage[]).map((p) => ({ page: p.page, script: p.script, text: p.text, recorded: done.includes(p.page) })),
  })
}

export async function POST(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const r = await load(request, (await ctx.params).orderId)
  if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (!(await consumeLimit('voice', [`order:${r.order.id}`]))) return tooMany()
  const url = new URL(request.url)
  const page = Number(url.searchParams.get('page'))
  const ms = Number(url.searchParams.get('ms')) || 0
  if (!(r.story.pages_json as HeritagePage[]).some((p) => p.page === page)) {
    return NextResponse.json({ error: 'No such page' }, { status: 400 })
  }
  const type = (request.headers.get('content-type') || '').split(';')[0].trim()
  if (!VOICE_TYPES[type]) return NextResponse.json({ error: 'Please record again.' }, { status: 415 })
  const data = Buffer.from(await request.arrayBuffer())
  if (!data.length || data.length > VOICE_MAX_BYTES) return NextResponse.json({ error: 'That recording is too long.' }, { status: 413 })
  await saveVoice({ id: r.order.id, user_id: r.order.user_id }, page, type, data, ms)
  return NextResponse.json({ saved: true, page })
}
