import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getOrderByRazorpayId, markPaid } from '@/lib/server/orders'
import { validWebhookSignature } from '@/lib/server/razorpay'
import { enqueueBookGeneration } from '@/lib/jobs/queue'
import { settleReferral } from '@/lib/server/referrals'
import { schedulePost } from '@/lib/server/posts'

export const dynamic = 'force-dynamic'

interface RazorpayWebhook {
  event: string
  payload: {
    payment?: { entity: { id: string; order_id: string; amount: number; currency?: string; status: string } }
    order?: { entity: { id: string; amount_paid?: number; amount: number } }
  }
}

// Razorpay → us. Signature-checked on the raw body, and idempotent: each
// event id is handled once, and only the call that marks the order paid
// starts generation.
export async function POST(request: Request) {
  const raw = await request.text()
  if (!validWebhookSignature(raw, request.headers.get('x-razorpay-signature'))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  let body: RazorpayWebhook
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'Bad JSON' }, { status: 400 })
  }
  if (body.event !== 'payment.captured' && body.event !== 'order.paid') {
    return NextResponse.json({ ignored: true })
  }

  const payment = body.payload.payment?.entity
  const razorpayOrderId = payment?.order_id || body.payload.order?.entity.id
  if (!payment || !razorpayOrderId) return NextResponse.json({ ignored: true })

  const admin = getAdminClient()
  const eventId = request.headers.get('x-razorpay-event-id') || `${body.event}:${payment.id}`
  const { error: dupError } = await admin
    .from('payment_events')
    .insert({ id: eventId, event: body.event, razorpay_order_id: razorpayOrderId })
  if (dupError) {
    // 23505 = already handled this event. Anything else: let Razorpay retry.
    if (dupError.code === '23505') return NextResponse.json({ duplicate: true })
    return NextResponse.json({ error: 'Could not record event' }, { status: 500 })
  }

  try {
    const order = await getOrderByRazorpayId(razorpayOrderId)
    if (!order) return NextResponse.json({ ignored: true })
    if (payment.amount !== order.amount || (payment.currency && payment.currency !== (order.currency ?? 'INR'))) {
      console.error('Webhook amount or currency does not match the order')
      return NextResponse.json({ ignored: true })
    }
    if (await markPaid(order.id, payment.id)) {
      await settleReferral(order.id)
      await schedulePost(order.id)
      await enqueueBookGeneration(order.id, order.attempts)
    }
    return NextResponse.json({ ok: true })
  } catch (e) {
    // Forget the event so Razorpay's retry is processed.
    await admin.from('payment_events').delete().eq('id', eventId)
    console.error('Webhook failed:', e instanceof Error ? e.message : 'unknown')
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
