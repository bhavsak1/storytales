import { NextResponse } from 'next/server'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { ensureBookPdf, getStoryForOrder } from '@/lib/server/books'
import { getOwnOrder } from '@/lib/server/orders'
import { cleanLine, type HeritagePage } from '@/lib/heritage'

// S11 "edit any line before you keep it": the owner changes a page's family
// language line, its pronunciation or the English line. On the free preview
// it changes the pages the paid book keeps; on a finished book the PDF is
// bound again.
export async function PATCH(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const order = await getOwnOrder(user.id, (await ctx.params).orderId)
  if (!order || order.flavour !== 'heritage') return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const body = await request.json().catch(() => ({}))
  const page = Number(body.page)
  const patch: Partial<HeritagePage> = {}
  for (const k of ['script', 'translit', 'text'] as const) {
    if (k in body) {
      const v = cleanLine(body[k])
      if (!v) return NextResponse.json({ error: 'A line can’t be empty.' }, { status: 400 })
      patch[k] = v
    }
  }
  if (!Number.isInteger(page) || !Object.keys(patch).length) return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  const admin = getAdminClient()

  if (order.status === 'draft' || order.status === 'previewed') {
    const pages = (order.preview?.pages ?? []) as HeritagePage[]
    const i = pages.findIndex((p) => p.page === page)
    if (!order.preview || i < 0) return NextResponse.json({ error: 'No such page' }, { status: 404 })
    pages[i] = { ...pages[i], ...patch }
    await admin.from('orders').update({ preview: { ...order.preview, pages } }).eq('id', order.id)
    return NextResponse.json({ page: pages[i] })
  }

  if (order.status !== 'ready') return NextResponse.json({ error: 'The book is still being made. Try again when it’s ready.' }, { status: 409 })
  const story = await getStoryForOrder(order.id)
  const pages = (story?.pages_json ?? []) as HeritagePage[]
  const i = pages.findIndex((p) => p.page === page)
  if (!story || i < 0) return NextResponse.json({ error: 'No such page' }, { status: 404 })
  pages[i] = { ...pages[i], ...patch }
  await admin.from('stories').update({ pages_json: pages, pdf_path: null }).eq('id', story.id)
  await ensureBookPdf(order, { ...story, pages_json: pages, pdf_path: null })
  return NextResponse.json({ page: pages[i] })
}
