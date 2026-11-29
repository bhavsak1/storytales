import { NextResponse } from 'next/server'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOrderByRazorpayId, markPaid } from '@/lib/server/orders'
import { validCheckoutSignature } from '@/lib/server/razorpay'
import { enqueueBookGeneration } from '@/lib/jobs/queue'
import { settleReferral } from '@/lib/server/referrals'
import { schedulePost } from '@/lib/server/posts'

// Fast path after Razorpay checkout: confirms the payment and starts the job,
// then returns at once. The webhook does the same if the tab is closed first;
// whichever arrives first starts generation, the other is a no-op.
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json()
    if (!validCheckoutSignature(String(razorpay_order_id), String(razorpay_payment_id), razorpay_signature)) {
      return NextResponse.json({ error: 'Payment verification failed. Invalid signature.' }, { status: 400 })
    }

    const order = await getOrderByRazorpayId(String(razorpay_order_id))
    if (!order || order.user_id !== user.id) {
      return NextResponse.json({ error: 'Order not found for this payment.' }, { status: 404 })
    }

    if (await markPaid(order.id, String(razorpay_payment_id))) {
      await settleReferral(order.id)
      await schedulePost(order.id)
      await enqueueBookGeneration(order.id, order.attempts)
    }
    return NextResponse.json({ success: true, orderId: order.id })
  } catch (error) {
    console.error('Verify payment failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Could not confirm the payment.' }, { status: 500 })
  }
}
