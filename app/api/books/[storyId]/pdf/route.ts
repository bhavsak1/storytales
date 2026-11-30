import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser } from '@/lib/server/auth'
import { signedPdfUrl } from '@/lib/server/storage'
import { ensureBookPdf, pdfIsStale, type StoryRow } from '@/lib/server/books'
import { getOrder } from '@/lib/server/orders'

export const dynamic = 'force-dynamic'
// A PDF saved with an older layout is rebuilt here, which can take a while.
export const maxDuration = 60

// Owner-only PDF download: checks the story's order belongs to the signed-in
// user, then redirects to a signed URL that expires in 10 minutes.
export async function GET(request: Request, ctx: { params: Promise<{ storyId: string }> }) {
  const { storyId } = await ctx.params
  const user = await getRequestUser(request)
  if (!user) {
    const next = `/api/books/${encodeURIComponent(storyId)}/pdf`
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, request.url))
  }
  if (!/^[0-9a-f-]{36}$/i.test(storyId)) return new NextResponse('Not found', { status: 404 })

  const { data: story } = await getAdminClient()
    .from('stories')
    .select('id, order_id, title, pages_json, pdf_path, pdf_url, orders!inner(user_id)')
    .eq('id', storyId)
    .eq('orders.user_id', user.id)
    .maybeSingle()
  if (!story?.pdf_path) return new NextResponse('Not found', { status: 404 })

  let path = story.pdf_path
  const order = await getOrder(story.order_id)
  if (order && pdfIsStale(order, story)) {
    try {
      path = await ensureBookPdf(order, story as unknown as StoryRow)
    } catch (e) {
      // Fall back to the saved copy rather than failing the download.
      console.error('PDF rebuild failed:', e instanceof Error ? e.message : 'unknown')
    }
  }
  return NextResponse.redirect(await signedPdfUrl(path))
}
