import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser } from '@/lib/server/auth'
import { getStoryForOrder } from '@/lib/server/books'
import { verifyLink } from '@/lib/server/preview-link'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The reader's data: the owner, or family with a signed link (?t=).
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await ctx.params
  if (!UUID.test(orderId)) return notFound()
  const admin = getAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, user_id, child_name, status, payment_status, details')
    .eq('id', orderId)
    .maybeSingle()
  if (!order || order.payment_status !== 'paid') return notFound()
  const user = await getRequestUser(request)
  const isOwner = !!user && user.id === order.user_id
  if (!isOwner && !verifyLink('read', order.id, new URL(request.url).searchParams.get('t'))) return notFound()

  if (order.status !== 'ready') return NextResponse.json({ state: 'making', childName: order.child_name })
  const story = await getStoryForOrder(order.id)
  if (!story) return NextResponse.json({ state: 'making', childName: order.child_name })
  const { data: ills } = await admin.from('illustrations').select('page_number, image_url').eq('order_id', order.id)
  const byPage = new Map((ills ?? []).map((r) => [r.page_number as number, r.image_url as string]))
  const pages = (story.pages_json ?? []) as { page: number; text: string }[]
  return NextResponse.json({
    state: 'ready',
    childName: order.child_name,
    title: story.title,
    dedication: (order.details as { dedication?: string })?.dedication || '',
    pages: pages.map((p) => ({ page: p.page, text: p.text, image: byPage.get(p.page) ?? null })),
    // Only the owner downloads the PDF (it is behind sign-in).
    pdfHref: isOwner && story.pdf_path ? `/api/books/${story.id}/pdf` : null,
    isOwner,
  })
}

function notFound() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}
