import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { ensureBookPdf, getStoryForOrder } from '@/lib/server/books'
import { getOwnOrder } from '@/lib/server/orders'

// "A note on the first page": saved as the dedication. If the PDF is already
// bound, it is bound again with the note.
export async function POST(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const { orderId } = await ctx.params
  const order = await getOwnOrder(user.id, orderId)
  if (!order || !['paid', 'generating', 'ready', 'failed'].includes(order.status)) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
  }
  const body = await request.json().catch(() => ({}))
  const note = typeof body.note === 'string' ? body.note.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300) : ''
  const details = { ...order.details, dedication: note }
  const admin = getAdminClient()
  await admin.from('orders').update({ details }).eq('id', order.id)

  const story = await getStoryForOrder(order.id)
  if (story?.pdf_path) {
    await admin.from('stories').update({ pdf_path: null }).eq('id', story.id)
    await ensureBookPdf({ ...order, details }, { ...story, pdf_path: null })
  }
  return NextResponse.json({ saved: true })
}
