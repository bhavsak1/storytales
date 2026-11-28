// Server-side order access. Every lookup is scoped to the signed-in owner.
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
}

const COLUMNS =
  'id, user_id, child_name, child_age, interests, theme, status, amount, book_type, razorpay_order_id, payment_status, details'

/** The order, only if it belongs to this user. */
export async function getOwnOrder(userId: string, orderId: unknown): Promise<OrderRow | null> {
  if (typeof orderId !== 'string' || !/^[0-9a-f-]{36}$/i.test(orderId)) return null
  const { data } = await getAdminClient()
    .from('orders')
    .select(COLUMNS)
    .eq('id', orderId)
    .eq('user_id', userId)
    .maybeSingle()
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

/**
 * Moves a paid order to `generating` exactly once. Returns false if the order
 * is not paid, or is already generating or complete (so a double click or a
 * repeated request can't pay for generation twice).
 */
export async function claimForGeneration(orderId: string): Promise<boolean> {
  const { data } = await getAdminClient()
    .from('orders')
    .update({ status: 'generating' })
    .eq('id', orderId)
    .eq('payment_status', 'paid')
    .not('status', 'in', '(generating,complete)')
    .select('id')
  return (data?.length ?? 0) === 1
}

export async function setOrderStatus(orderId: string, status: string): Promise<void> {
  await getAdminClient().from('orders').update({ status }).eq('id', orderId)
}
