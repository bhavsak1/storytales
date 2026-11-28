import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getStoryForOrder } from '@/lib/server/books'
import { getPostForOrder } from '@/lib/server/posts'
import { verifyLink } from '@/lib/server/preview-link'
import { getTopic } from '@/lib/server/topics'
import { formatDelivery } from '@/lib/post'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// S10: what the family sees when the post arrives. Only with the private
// link from the email, and only once the post has been sent.
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await ctx.params
  if (!UUID.test(orderId) || !verifyLink('read', orderId, new URL(request.url).searchParams.get('t'))) return notFound()
  const post = await getPostForOrder(orderId)
  if (!post || post.status !== 'sent') return notFound()
  const { data: order } = await getAdminClient().from('orders').select('status').eq('id', orderId).single()
  const story = order?.status === 'ready' ? await getStoryForOrder(orderId) : null
  if (!story) return notFound()
  return NextResponse.json({
    toName: post.to_name,
    fromName: post.from_name,
    note: post.note,
    occasion: (await getTopic(post.occasion, 'post'))?.title ?? '',
    title: story.title,
    delivered: formatDelivery(post.sent_at ?? post.deliver_at, post.time_zone),
  })
}

function notFound() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}
