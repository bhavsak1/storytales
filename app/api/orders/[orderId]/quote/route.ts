import { NextResponse } from 'next/server'
import { formatPrice, productFor } from '@/lib/pricing'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOwnOrder } from '@/lib/server/orders'
import { chargeFor } from '@/lib/server/prices'
import { quote } from '@/lib/server/referrals'

export const dynamic = 'force-dynamic'

// What checkout shows: the price, any friend's code or earned credit, and the
// total. The same quote() runs again in create-order, so this is display only.
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const { orderId } = await ctx.params
  const order = await getOwnOrder(user.id, orderId)
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  // S12: the order's currency was fixed when its preview was made.
  const currency = order.currency ?? 'INR'
  const price = await chargeFor(productFor(order.book_type), currency)
  const code = new URL(request.url).searchParams.get('code')
  // A guest has no history yet; they'll sign in before paying.
  const q = await quote(user.id, price, code, order.id, currency)
  return NextResponse.json({
    ...q,
    currency,
    label: {
      price: formatPrice(q.price, currency),
      codeDiscount: formatPrice(q.codeDiscount, currency),
      credit: formatPrice(q.credit, currency),
      total: formatPrice(q.total, currency),
    },
  })
}
