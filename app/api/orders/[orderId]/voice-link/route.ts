import { NextResponse } from 'next/server'
import { config } from '@/lib/config'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOwnOrder } from '@/lib/server/orders'
import { signLink, VOICE_LINK_DAYS } from '@/lib/server/preview-link'

// S11: a link the parent sends to the grandparent to record each page.
// No app or sign-up; the link works for 14 days.
export async function POST(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user || user.is_anonymous) return unauthorized()
  const order = await getOwnOrder(user.id, (await ctx.params).orderId)
  if (!order || order.flavour !== 'heritage' || order.status !== 'ready') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  const t = signLink('voice', order.id, new Date(Date.now() + VOICE_LINK_DAYS * 86400000))
  return NextResponse.json({ url: `${config.appUrl}/voice/${order.id}?t=${t}` })
}
