import { NextResponse } from 'next/server'
import { config } from '@/lib/config'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOwnOrder } from '@/lib/server/orders'
import { FAMILY_LINK_DAYS, signLink } from '@/lib/server/preview-link'

// "Send to family": a read-only link to the finished book, valid 90 days.
// Only for paid orders; anyone with the link can read the book (not the PDF).
export async function POST(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const { orderId } = await ctx.params
  const order = await getOwnOrder(user.id, orderId)
  if (!order || order.payment_status !== 'paid') return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  const expires = new Date(Date.now() + FAMILY_LINK_DAYS * 24 * 60 * 60 * 1000)
  const url = `${config.appUrl}/read/${order.id}?t=${signLink('read', order.id, expires)}`
  return NextResponse.json({ url, childName: order.child_name })
}
