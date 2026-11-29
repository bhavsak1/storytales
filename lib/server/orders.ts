// Server-side order access. Every lookup is scoped to the signed-in owner.
import type { HelperAnswers } from '@/lib/helpers'
import type { HeritageAnswers } from '@/lib/heritage'
import type { ArtStyle, Currency, RegionCode } from '@/lib/regions'
import { getAdminClient } from './admin'

export type BookType = 'storybook' | 'coloringbook'

export interface OrderDetails {
  gender?: string
  storyLength?: string
  dedication?: string
  email?: string
  photoPath?: string | null
  mode?: 'abc' | '123'
  pageCount?: number
  /** Helper books (S9): the family's words, comfort, worry and routine. */
  helper?: HelperAnswers | null
  /** Heritage edition (S11): language, grandparent word, two homes, page mode. */
  heritage?: HeritageAnswers | null
}

export interface OrderRow {
  id: string
  user_id: string | null
  child_name: string
  child_age: string
  interests: string
  theme: string
  status: string
  amount: number
  book_type: BookType
  razorpay_order_id: string | null
  payment_status: string
  details: OrderDetails
  preview: OrderPreview | null
  attempts: number
  email_sent_at: string | null
  gift?: boolean
  previewed_at?: string | null
  created_at?: string
  flavour?: string
  topic_slug?: string | null
  /** S12: region, charge currency and house art style. */
  region?: RegionCode
  currency?: Currency
  art_style?: ArtStyle | null
}

export type OrderStatus = 'draft' | 'previewed' | 'paid' | 'generating' | 'ready' | 'failed'

/** The free preview, saved so the paid book keeps the same pages 1–2. */
export interface OrderPreview {
  title: string
  pages: { page: number; text: string; scene?: unknown }[]
  illustrations: (string | null)[]
}

const COLUMNS =
  'id, user_id, child_name, child_age, interests, theme, status, amount, book_type, razorpay_order_id, payment_status, details, preview, attempts, email_sent_at, gift, previewed_at, created_at, flavour, topic_slug, region, currency, art_style'

/** The order, only if it belongs to this user. */
export async function getOwnOrder(userId: string, orderId: unknown): Promise<OrderRow | null> {
  if (typeof orderId !== 'string' || !/^[0-9a-f-]{36}$/i.test(orderId)) return null
  const { data, error } = await getAdminClient()
    .from('orders')
    .select(COLUMNS)
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) console.error('getOwnOrder failed:', error.message)
  return (data as OrderRow | null) ?? null
}

export async function getOrderByRazorpayId(razorpayOrderId: string): Promise<OrderRow | null> {
  const { data } = await getAdminClient()
    .from('orders')
    .select(COLUMNS)
    .eq('razorpay_order_id', razorpayOrderId)
    .maybeSingle()
  return (data as OrderRow | null) ?? null
}

export async function getOrder(orderId: string): Promise<OrderRow | null> {
  const { data } = await getAdminClient().from('orders').select(COLUMNS).eq('id', orderId).maybeSingle()
  return (data as OrderRow | null) ?? null
}

/**
 * Moves an order from one of `from` to `to` and stamps `<to>_at`. Only one
 * caller can win a given transition, so it is safe against double clicks,
 * repeated webhooks and job retries. Returns true if this call moved it.
 */
export async function transition(
  orderId: string,
  from: OrderStatus[],
  to: OrderStatus,
  extra: Record<string, unknown> = {}
): Promise<boolean> {
  const { data } = await getAdminClient()
    .from('orders')
    .update({ status: to, [`${to}_at`]: new Date().toISOString(), ...extra })
    .eq('id', orderId)
    .in('status', from)
    .select('id')
  return (data?.length ?? 0) === 1
}

/** Marks a draft/previewed order paid. True only for the call that did it. */
export function markPaid(orderId: string, paymentId: string): Promise<boolean> {
  return transition(orderId, ['draft', 'previewed'], 'paid', { payment_status: 'paid', payment_id: paymentId })
}

/** Paid → generating, exactly once per attempt. */
export function claimForGeneration(orderId: string): Promise<boolean> {
  return transition(orderId, ['paid'], 'generating')
}
