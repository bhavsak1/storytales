import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'

// After a guest signs in at checkout (Google or email code), their preview
// moves from the anonymous guest to the real account. The browser proves it
// was that guest by sending the guest's access token, kept from before sign-in.
export async function POST(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user || user.is_anonymous) return unauthorized()
  const { orderId } = await ctx.params
  const body = await request.json().catch(() => ({}))
  const guestToken = typeof body.guestToken === 'string' ? body.guestToken : ''
  if (!guestToken) return NextResponse.json({ error: 'Missing guest session.' }, { status: 400 })

  const admin = getAdminClient()
  const { data: guest, error } = await admin.auth.getUser(guestToken)
  if (error || !guest.user) return NextResponse.json({ error: 'The guest session has expired.' }, { status: 401 })
  if (guest.user.id === user.id) return NextResponse.json({ claimed: 0 }) // already the same account
  if (!guest.user.is_anonymous) return NextResponse.json({ error: 'Not a guest session.' }, { status: 403 })

  const { data: order } = await admin.from('orders').select('id, user_id').eq('id', orderId).maybeSingle()
  if (!order || order.user_id !== guest.user.id) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })

  // Everything the guest made moves together: unpaid previews, the photo
  // consent and drafts. Paid orders can't belong to a guest (create-order
  // refuses anonymous users).
  const { data: moved } = await admin
    .from('orders')
    .update({ user_id: user.id })
    .eq('user_id', guest.user.id)
    .in('status', ['draft', 'previewed'])
    .select('id')
  await admin.from('photo_consents').update({ user_id: user.id }).eq('user_id', guest.user.id)
  await admin.from('drafts').update({ user_id: user.id }).eq('user_id', guest.user.id)
  return NextResponse.json({ claimed: moved?.length ?? 0 })
}
