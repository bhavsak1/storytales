import { NextResponse } from 'next/server'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOwnOrder } from '@/lib/server/orders'
import { bookPdfRoute, ensureBookPdf, getStoryForOrder } from '@/lib/server/books'

export const dynamic = 'force-dynamic'

// Builds (once) and returns the PDF link for the caller's own paid order.
// Works for storybooks and colouring books.
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()

    const { orderId } = await request.json()
    const order = await getOwnOrder(user.id, orderId)
    if (!order || order.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    }
    const story = await getStoryForOrder(order.id)
    if (!story) return NextResponse.json({ error: 'The book is not ready yet.' }, { status: 409 })

    await ensureBookPdf(order, story)
    return NextResponse.json({ success: true, pdfUrl: bookPdfRoute(story.id) })
  } catch (error) {
    console.error('PDF failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Could not make the PDF.' }, { status: 500 })
  }
}
