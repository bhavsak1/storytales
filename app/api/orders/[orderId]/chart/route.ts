import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser } from '@/lib/server/auth'
import { helperExtrasFor } from '@/lib/server/books'
import { verifyLink } from '@/lib/server/preview-link'
import { isShowcased } from '@/lib/server/showcase'
import { renderRewardChartPdf, type PaperSize } from '@/lib/pdf/helper-extras'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// S9: the Helper book's reward chart as its own PDF, to print again each
// week. ?size=a4 (default) or letter. The owner, or family with the read link.
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await ctx.params
  if (!UUID.test(orderId)) return notFound()
  const { data: order } = await getAdminClient()
    .from('orders')
    .select('id, user_id, child_name, payment_status, flavour, topic_slug')
    .eq('id', orderId)
    .maybeSingle()
  if (!order || order.payment_status !== 'paid') return notFound()
  const url = new URL(request.url)
  const user = await getRequestUser(request)
  // S13: a book on the home-page shelf has its chart open too.
  if (!(user && user.id === order.user_id) && !verifyLink('read', order.id, url.searchParams.get('t')) && !(await isShowcased(order.id))) {
    return notFound()
  }

  const extras = await helperExtrasFor(order)
  if (!extras) return notFound()
  const size: PaperSize = url.searchParams.get('size') === 'letter' ? 'letter' : 'a4'
  const pdf = await renderRewardChartPdf(extras, order.child_name as string, size)
  return new Response(new Uint8Array(pdf), {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `inline; filename="reward-chart-${size}.pdf"`,
      'cache-control': 'private, no-store',
    },
  })
}

function notFound() {
  return new Response('Not found', { status: 404 })
}
