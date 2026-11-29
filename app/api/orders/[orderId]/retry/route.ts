import { NextResponse } from 'next/server'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOwnOrder, transition } from '@/lib/server/orders'
import { enqueueBookGeneration } from '@/lib/jobs/queue'

// "Try again" for a paid order whose generation failed. Never runs for an
// unpaid order; work already saved (story, pictures) is reused.
export async function POST(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const { orderId } = await ctx.params
  const order = await getOwnOrder(user.id, orderId)
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  if (order.payment_status !== 'paid') {
    return NextResponse.json({ error: 'This order has not been paid.' }, { status: 402 })
  }
  const attempt = order.attempts + 1
  if (!(await transition(order.id, ['failed'], 'paid', { attempts: attempt }))) {
    return NextResponse.json({ error: 'This book is not in a failed state.' }, { status: 409 })
  }
  await enqueueBookGeneration(order.id, attempt)
  return NextResponse.json({ success: true, status: 'paid' })
}
