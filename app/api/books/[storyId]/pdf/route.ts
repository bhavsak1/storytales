import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser } from '@/lib/server/auth'
import { signedPdfUrl } from '@/lib/server/storage'

export const dynamic = 'force-dynamic'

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
    .select('pdf_path, orders!inner(user_id)')
    .eq('id', storyId)
    .eq('orders.user_id', user.id)
    .maybeSingle()
  if (!story?.pdf_path) return new NextResponse('Not found', { status: 404 })

  return NextResponse.redirect(await signedPdfUrl(story.pdf_path))
}
