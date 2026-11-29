import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { getOwnOrder } from '@/lib/server/orders'
import { getStoryForOrder } from '@/lib/server/books'
import { postSummary } from '@/lib/server/posts'

export const dynamic = 'force-dynamic'

// Live status for the parent's "making your book" screen (polled).
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const { orderId } = await ctx.params
  const order = await getOwnOrder(user.id, orderId)
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })

  if (order.status !== 'ready') {
    // Real steps for the "stitching" screen: is the story written, are the
    // pictures painted, is the PDF bound?
    const story = await getStoryForOrder(order.id)
    const { count } = await getAdminClient()
      .from('illustrations')
      .select('id', { count: 'exact', head: true })
      .eq('order_id', order.id)
    return NextResponse.json({
      status: order.status,
      childName: order.child_name,
      gift: order.gift ?? false,
      dedication: order.details?.dedication ?? '',
      steps: { written: !!story, painted: (count ?? 0) > 0, bound: !!story?.pdf_path },
      post: order.flavour === 'post' ? await postSummary(order.id) : null,
    })
  }

  const story = await getStoryForOrder(order.id)
  const { data: ills } = await getAdminClient()
    .from('illustrations')
    .select('page_number, image_url')
    .eq('order_id', order.id)
  const byPage = new Map((ills ?? []).map((r) => [r.page_number as number, r.image_url as string]))
  const pages = (story?.pages_json ?? []) as { page: number }[]
  return NextResponse.json({
    status: order.status,
    childName: order.child_name,
    dedication: order.details?.dedication ?? '',
    steps: { written: true, painted: true, bound: true },
    story: story ? { title: story.title, pages } : null,
    illustrations: pages.map((p) => byPage.get(p.page) ?? null),
    pdfUrl: story?.pdf_url ?? null,
    post: order.flavour === 'post' ? await postSummary(order.id) : null,
  })
}
