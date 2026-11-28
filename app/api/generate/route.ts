import { NextResponse } from 'next/server'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { claimForGeneration, getOwnOrder } from '@/lib/server/orders'
import { fulfilOrder } from '@/lib/server/fulfil'

export const maxDuration = 300

// Retries generation for the signed-in user's own paid order (for example
// after a failure). There is no unpaid path any more.
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()

    const { orderId } = await request.json()
    const order = await getOwnOrder(user.id, orderId)
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    if (order.payment_status !== 'paid') {
      return NextResponse.json({ error: 'This order has not been paid.' }, { status: 402 })
    }
    if (!(await claimForGeneration(order.id))) {
      return NextResponse.json({ error: 'This book is already made or being made.' }, { status: 409 })
    }

    const book = await fulfilOrder(order)
    return NextResponse.json({ success: true, orderId: order.id, story: book.story, illustrations: book.illustrations })
  } catch (error) {
    console.error('Generate failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Story generation failed.' }, { status: 500 })
  }
}
