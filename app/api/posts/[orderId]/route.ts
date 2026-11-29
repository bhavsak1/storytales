import { NextResponse } from 'next/server'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOwnOrder } from '@/lib/server/orders'
import { cancelPost, getPostForOrder, updatePost, type PostPatch } from '@/lib/server/posts'
import { cleanPostAnswers, deliveryProblem, utcToZoned, validEmail, zonedToUtc } from '@/lib/post'

export const dynamic = 'force-dynamic'

async function ownPost(request: Request, orderId: string) {
  const user = await getRequestUser(request)
  if (!user) return { error: unauthorized() }
  const order = await getOwnOrder(user.id, orderId)
  const post = order && order.flavour === 'post' ? await getPostForOrder(order.id) : null
  if (!post) return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) }
  return { post }
}

function view(p: NonNullable<Awaited<ReturnType<typeof getPostForOrder>>>) {
  const { date, time } = utcToZoned(new Date(p.deliver_at), p.time_zone)
  return {
    status: p.status,
    toName: p.to_name,
    from: p.from_name,
    note: p.note,
    recipient: p.recipient,
    date,
    time,
    timeZone: p.time_zone,
    editable: p.status === 'draft' || p.status === 'scheduled',
  }
}

// S10: the owner reads, edits (until it's sent) or cancels a post.
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const r = await ownPost(request, (await ctx.params).orderId)
  if ('error' in r) return r.error
  return NextResponse.json(view(r.post))
}

export async function PATCH(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const r = await ownPost(request, (await ctx.params).orderId)
  if ('error' in r) return r.error
  const body = await request.json().catch(() => ({}))
  const a = cleanPostAnswers({ ...body, occasion: r.post.occasion })
  if (!a) return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  const at = zonedToUtc(a.date, a.time, a.timeZone)
  const problem = deliveryProblem(at)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })
  if (!validEmail(a.recipient)) return NextResponse.json({ error: 'Please add the email it goes to.' }, { status: 400 })
  if (!a.from) return NextResponse.json({ error: 'Who is it from?' }, { status: 400 })
  const toName = typeof body.toName === 'string' ? body.toName.replace(/[<>{}\u0000-\u001f]/g, '').trim().slice(0, 60) : ''
  const patch: PostPatch = {
    from_name: a.from,
    note: a.note,
    recipient: a.recipient,
    deliver_at: at!.toISOString(),
    time_zone: a.timeZone,
    ...(toName ? { to_name: toName } : {}),
  }
  const updated = await updatePost(r.post, patch)
  if (!updated) return NextResponse.json({ error: 'This post has already gone, so it can’t be changed.' }, { status: 409 })
  return NextResponse.json(view(updated))
}

export async function DELETE(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const r = await ownPost(request, (await ctx.params).orderId)
  if ('error' in r) return r.error
  if (!(await cancelPost(r.post))) return NextResponse.json({ error: 'This post has already gone.' }, { status: 409 })
  return NextResponse.json({ status: 'cancelled' })
}
