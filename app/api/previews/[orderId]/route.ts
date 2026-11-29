import { NextResponse } from 'next/server'
import { getRequestUser } from '@/lib/server/auth'
import { getAdminClient } from '@/lib/server/admin'
import { getPrices } from '@/lib/server/prices'
import { verifyPreviewLink } from '@/lib/server/preview-link'
import { formatPrice } from '@/lib/pricing'
import { resolvePageCount } from '@/lib/story-prompts'
import { HELPER_PAGES, familyWords } from '@/lib/helpers'
import { postSummary } from '@/lib/server/posts'
import { PREVIEW_PAGES, previewExpiresAt, type PreviewProgress } from '@/lib/generation/preview'
import type { OrderPreview } from '@/lib/server/orders'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The painting screen and the preview read this. Open to the order's owner
// (a guest's anonymous session counts) or to anyone holding a valid emailed
// link (?t=). Everyone else gets 404, so ids can't be probed.
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await ctx.params
  if (!UUID.test(orderId)) return notFound()
  const { data: order } = await getAdminClient()
    .from('orders')
    .select('id, user_id, child_name, child_age, status, previewed_at, preview, preview_progress, book_type, flavour, details, currency')
    .eq('id', orderId)
    .maybeSingle()
  if (!order || order.book_type !== 'storybook') return notFound()

  const token = new URL(request.url).searchParams.get('t')
  const user = await getRequestUser(request)
  const isOwner = !!user && user.id === order.user_id
  if (!isOwner && !verifyPreviewLink(order.id, token)) return notFound()

  const childName = order.child_name as string
  if (order.status === 'draft') {
    const progress = (order.preview_progress ?? { stage: 'writing', done: 0, total: PREVIEW_PAGES }) as PreviewProgress
    return NextResponse.json({ state: progress.stage, progress, childName })
  }
  if (order.status !== 'previewed') return NextResponse.json({ state: 'unlocked', childName })

  const expiresAt = previewExpiresAt(order.previewed_at)
  if (!expiresAt || expiresAt.getTime() <= Date.now()) {
    return NextResponse.json({ state: 'expired', childName }, { status: 410 })
  }
  const preview = order.preview as OrderPreview
  const prices = await getPrices()
  // S12: in the currency this order was quoted in.
  const currency = (order.currency as string | null) ?? 'INR'
  const digital = prices.find((p) => p.product === 'storybook_digital' && p.flavour === 'standard' && p.currency === currency && !p.coming_soon)
  const totalPages = order.flavour === 'helper' ? HELPER_PAGES : resolvePageCount('recommended', order.child_age)
  return NextResponse.json({
    state: 'ready',
    childName,
    title: preview.title,
    pages: preview.pages.map((p) => {
      const h = p as { script?: string; translit?: string }
      return { page: p.page, text: p.text, ...(h.script ? { script: h.script, translit: h.translit ?? '' } : {}) }
    }),
    illustrations: preview.illustrations,
    morePages: Math.max(0, totalPages - preview.pages.length),
    priceLabel: digital ? formatPrice(digital.amount_minor, digital.currency) : null,
    expiresAt: expiresAt.toISOString(),
    isOwner,
    // Helper books: the family's words to point out, and the chart that comes with it.
    helper: order.flavour === 'helper',
    familyWords: order.flavour === 'helper' && order.details?.helper ? familyWords(order.details.helper) : [],
    // StoryGennie Post: when and where it goes. The recipient only for the owner.
    post: order.flavour === 'post' ? await publicPost(order.id, isOwner) : null,
    // Heritage (S11): which language and how each page shows.
    heritage: order.flavour === 'heritage' && order.details?.heritage
      ? { lang: order.details.heritage.lang, mode: order.details.heritage.mode, elder: order.details.heritage.elder }
      : null,
  })
}

function notFound() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}

async function publicPost(orderId: string, isOwner: boolean) {
  const p = await postSummary(orderId)
  if (!p) return null
  return { toName: p.toName, fromName: p.fromName, when: p.when, recipient: isOwner ? p.recipient : null }
}
