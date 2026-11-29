// The home-page shelf (S13): real books the owner chose, with the parent's
// permission recorded. A shelved book can be read by anyone at /read/<id>
// (no PDF and no grandparent voices).
import type { Spine } from '@/app/components/v2'
import { getAdminClient } from './admin'

export const TONES: Spine['tone'][] = ['ink', 'vermilion', 'green', 'turmeric', 'plum']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface ShowcaseRow {
  id: string
  order_id: string
  title: string
  tone: Spine['tone']
  lang: string | null
  sort: number
  active: boolean
}

/** Shelved books that are still paid and ready, in shelf order. */
export async function getShowcase(): Promise<Spine[]> {
  try {
    const { data } = await getAdminClient()
      .from('showcase_books')
      .select('order_id, title, tone, lang, sort, orders!inner(status, payment_status)')
      .eq('active', true)
      .eq('orders.status', 'ready')
      .eq('orders.payment_status', 'paid')
      .order('sort')
      .order('created_at')
      .limit(12)
    return ((data ?? []) as unknown as ShowcaseRow[]).map((r, i) => ({
      title: r.title,
      href: `/read/${r.order_id}`,
      tone: r.tone,
      lang: r.lang ?? undefined,
      // A little variety, like a real shelf.
      height: [280, 250, 300, 265, 290, 240][i % 6],
    }))
  } catch {
    return []
  }
}

export async function isShowcased(orderId: string): Promise<boolean> {
  const { data } = await getAdminClient().from('showcase_books').select('id').eq('order_id', orderId).eq('active', true).limit(1)
  return (data?.length ?? 0) > 0
}

export async function listShowcase(): Promise<ShowcaseRow[]> {
  const { data } = await getAdminClient().from('showcase_books').select('id, order_id, title, tone, lang, sort, active').order('sort')
  return (data ?? []) as ShowcaseRow[]
}

export type AddResult = { ok: true } | { ok: false; error: string }

export async function addToShowcase(input: {
  orderId: unknown
  title: unknown
  tone: unknown
  lang: unknown
  sort: unknown
  permission: unknown
}): Promise<AddResult> {
  const orderId = String(input.orderId ?? '')
  const title = String(input.title ?? '').trim().slice(0, 60)
  const tone = TONES.includes(input.tone as Spine['tone']) ? (input.tone as Spine['tone']) : 'ink'
  const lang = ['hi', 'gu', 'ta'].includes(String(input.lang)) ? String(input.lang) : null
  if (!UUID.test(orderId)) return { ok: false, error: 'Pick a book.' }
  if (!title) return { ok: false, error: 'Give the spine a title.' }
  if (input.permission !== true) return { ok: false, error: 'Only shelve a book when its parent has said yes.' }
  const db = getAdminClient()
  const { data: order } = await db.from('orders').select('status, payment_status, book_type').eq('id', orderId).maybeSingle()
  if (!order || order.status !== 'ready' || order.payment_status !== 'paid' || order.book_type !== 'storybook') {
    return { ok: false, error: 'Only a paid, finished storybook can go on the shelf.' }
  }
  const { error } = await db.from('showcase_books').upsert(
    {
      order_id: orderId,
      title,
      tone,
      lang,
      sort: Number(input.sort) || 0,
      parent_permission_at: new Date().toISOString(),
      active: true,
    },
    { onConflict: 'order_id' }
  )
  return error ? { ok: false, error: 'Could not save.' } : { ok: true }
}

export async function removeFromShowcase(id: unknown): Promise<void> {
  if (typeof id !== 'string' || !UUID.test(id)) return
  await getAdminClient().from('showcase_books').delete().eq('id', id)
}
