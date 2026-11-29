import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser } from '@/lib/server/auth'
import { getStoryForOrder, helperExtrasFor } from '@/lib/server/books'
import { withChild } from '@/lib/helpers'
import { getGlossary } from '@/lib/server/glossary'
import { voicesFor } from '@/lib/server/voices'
import type { HeritagePage } from '@/lib/heritage'
import { verifyLink } from '@/lib/server/preview-link'
import { isShowcased } from '@/lib/server/showcase'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The reader's data: the owner, family with a signed link (?t=), or anyone
// for a book the owner put on the home-page shelf (S13), without the PDF or
// recorded voices.
export async function GET(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await ctx.params
  if (!UUID.test(orderId)) return notFound()
  const admin = getAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, user_id, child_name, status, payment_status, details, flavour, topic_slug')
    .eq('id', orderId)
    .maybeSingle()
  if (!order || order.payment_status !== 'paid') return notFound()
  const user = await getRequestUser(request)
  const isOwner = !!user && user.id === order.user_id
  const family = !isOwner && verifyLink('read', order.id, new URL(request.url).searchParams.get('t'))
  const showcase = !isOwner && !family && (await isShowcased(order.id))
  if (!isOwner && !family && !showcase) return notFound()

  if (order.status !== 'ready') return NextResponse.json({ state: 'making', childName: order.child_name })
  const story = await getStoryForOrder(order.id)
  if (!story) return NextResponse.json({ state: 'making', childName: order.child_name })
  const { data: ills } = await admin.from('illustrations').select('page_number, image_url').eq('order_id', order.id)
  const byPage = new Map((ills ?? []).map((r) => [r.page_number as number, r.image_url as string]))
  const pages = (story.pages_json ?? []) as { page: number; text: string }[]
  const extras = await helperExtrasFor(order)
  const t = new URL(request.url).searchParams.get('t')
  const chartQ = (size: string) => `/api/orders/${order.id}/chart?size=${size}${!isOwner && t ? `&t=${encodeURIComponent(t)}` : ''}`
  return NextResponse.json({
    state: 'ready',
    childName: order.child_name,
    title: story.title,
    dedication: (order.details as { dedication?: string })?.dedication || '',
    pages: pages.map((p) => {
      const h = p as unknown as Partial<HeritagePage>
      return { page: p.page, text: p.text, image: byPage.get(p.page) ?? null, ...(h.script ? { script: h.script, translit: h.translit ?? '' } : {}) }
    }),
    // Only the owner downloads the PDF (it is behind sign-in).
    pdfHref: isOwner && story.pdf_path ? `/api/books/${story.id}/pdf` : null,
    isOwner,
    // Heritage (S11): language, page mode, glossary and recorded voices.
    heritage: await heritageFor(order, !showcase),
    // Helper books (S9): printable chart and the "For grown-ups" tips.
    helper: extras
      ? {
          chartA4: chartQ('a4'),
          chartLetter: chartQ('letter'),
          grownUps: extras.grown_ups.map((tip) => withChild(tip, order.child_name as string)),
        }
      : null,
  })
}

function notFound() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}

async function heritageFor(order: { id: string; flavour?: string; details: unknown }, withVoices: boolean) {
  const h = (order.details as { heritage?: { lang: 'hi' | 'gu' | 'ta'; mode: string; elder: string } })?.heritage
  if (order.flavour !== 'heritage' || !h) return null
  return { lang: h.lang, mode: h.mode, elder: h.elder, glossary: await getGlossary(h.lang), voices: withVoices ? await voicesFor(order.id) : {} }
}
