import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { claimForGeneration, getOrderByRazorpayId } from '@/lib/server/orders'
import { fulfilOrder } from '@/lib/server/fulfil'

export const maxDuration = 300

function validSignature(orderId: string, paymentId: string, signature: string): boolean {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(String(signature || ''))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// Used by both the storybook and the colouring book checkout. Everything
// needed to generate the book is read from the saved order, not the body.
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json()
    if (!validSignature(String(razorpay_order_id), String(razorpay_payment_id), razorpay_signature)) {
      return NextResponse.json({ error: 'Payment verification failed. Invalid signature.' }, { status: 400 })
    }

    const order = await getOrderByRazorpayId(String(razorpay_order_id))
    if (!order || order.user_id !== user.id) {
      return NextResponse.json({ error: 'Order not found for this payment.' }, { status: 404 })
    }

    if (order.payment_status !== 'paid') {
      const { error } = await getAdminClient()
        .from('orders')
        .update({ payment_id: razorpay_payment_id, payment_status: 'paid' })
        .eq('id', order.id)
      if (error) return NextResponse.json({ error: 'Could not update the order.' }, { status: 500 })
      order.payment_status = 'paid'
    }

    if (!(await claimForGeneration(order.id))) {
      return NextResponse.json({ error: 'This book is already being made.' }, { status: 409 })
    }

    const book = await fulfilOrder(order)
    return NextResponse.json({
      success: true,
      orderId: order.id,
      story: book.story,
      illustrations: book.illustrations,
    })
  } catch (error) {
    console.error('Verify payment failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Story generation failed.' }, { status: 500 })
  }
}
