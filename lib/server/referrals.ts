// Referrals (S8, OI-04 lean): the same ₹ discount for both sides.
// - A friend who enters a code gets the discount on their first paid book.
// - When that friend pays, the code's owner gets a credit for their next book.
// The amount is the active `referral_discount` row in prices.
import crypto from 'crypto'
import { getAdminClient } from './admin'
import { getPrices } from './prices'

/** Razorpay's smallest charge is ₹1. */
export const MIN_CHARGE_MINOR = 100
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O, 1/I/L

export async function referralDiscount(): Promise<number> {
  const row = (await getPrices()).find((p) => p.product === 'referral_discount' && p.currency === 'INR' && !p.coming_soon)
  return row?.amount_minor ?? 0
}

export function normaliseCode(code: unknown): string {
  return typeof code === 'string' ? code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24) : ''
}

function randomCode(prefix: string): string {
  const bytes = crypto.randomBytes(4)
  const tail = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('')
  const clean = prefix.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'STORY'
  return `${clean}-${tail}`
}

/** The parent's code, made on first use. `hint` is a first name for the prefix. */
export async function codeFor(userId: string, hint = ''): Promise<string> {
  const admin = getAdminClient()
  const { data } = await admin.from('referral_codes').select('code').eq('user_id', userId).maybeSingle()
  if (data) return data.code as string
  for (let i = 0; i < 5; i++) {
    const code = randomCode(hint)
    const { error } = await admin.from('referral_codes').insert({ user_id: userId, code })
    if (!error) return code
    if (error.code !== '23505') break
    const again = await admin.from('referral_codes').select('code').eq('user_id', userId).maybeSingle()
    if (again.data) return again.data.code as string
  }
  throw new Error('Could not make a referral code')
}

export interface Quote {
  price: number
  /** Off for using a friend's code (first book only). */
  codeDiscount: number
  /** Off from a credit earned by referring someone. */
  credit: number
  creditId: string | null
  total: number
  code: string | null
  /** Why a code didn't apply, in plain words. */
  codeNote: string | null
}

async function hasPaidBefore(userId: string, exceptOrderId?: string): Promise<boolean> {
  let q = getAdminClient().from('orders').select('id').eq('user_id', userId).eq('payment_status', 'paid').limit(1)
  if (exceptOrderId) q = q.neq('id', exceptOrderId)
  const { data } = await q
  return (data?.length ?? 0) > 0
}

/**
 * What this parent pays for a book at `price`, with any code or credit.
 * Codes and credits are in ₹, so they apply to ₹ orders only (S12).
 */
export async function quote(
  userId: string,
  price: number,
  rawCode: unknown,
  orderId?: string,
  currency = 'INR'
): Promise<Quote> {
  const admin = getAdminClient()
  const code = normaliseCode(rawCode) || null
  if (currency !== 'INR') {
    return {
      price,
      codeDiscount: 0,
      credit: 0,
      creditId: null,
      total: price,
      code: null,
      codeNote: code ? 'Friend’s codes work on ₹ books for now.' : null,
    }
  }
  const amount = await referralDiscount()
  let codeDiscount = 0
  let codeNote: string | null = null

  if (code && amount > 0) {
    const { data: owner } = await admin.from('referral_codes').select('user_id').eq('code', code).maybeSingle()
    if (!owner) codeNote = 'That code wasn’t found.'
    else if (owner.user_id === userId) codeNote = 'That’s your own code. Share it with a friend instead.'
    else if (await hasPaidBefore(userId, orderId)) codeNote = 'Codes are for a first book.'
    else codeDiscount = amount
  }

  let credit = 0
  let creditId: string | null = null
  const { data: credits } = await admin
    .from('referral_credits')
    .select('id, amount_minor')
    .eq('user_id', userId)
    .is('used_order_id', null)
    .order('created_at')
    .limit(1)
  if (credits?.length) {
    credit = credits[0].amount_minor as number
    creditId = credits[0].id as string
  }

  // Never below Razorpay's minimum; trim the credit first, then the code.
  const room = Math.max(0, price - MIN_CHARGE_MINOR)
  codeDiscount = Math.min(codeDiscount, room)
  credit = Math.min(credit, room - codeDiscount)
  if (credit === 0) creditId = null
  return {
    price,
    codeDiscount,
    credit,
    creditId,
    total: price - codeDiscount - credit,
    code: codeDiscount > 0 ? code : null,
    codeNote,
  }
}

/**
 * After an order is paid: use up its credit and give the code's owner theirs.
 * Safe to run twice (verify-payment and the webhook both call it).
 */
export async function settleReferral(orderId: string): Promise<void> {
  const admin = getAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, user_id, referral_code, discount_minor, credit_id, payment_status')
    .eq('id', orderId)
    .maybeSingle()
  if (!order || order.payment_status !== 'paid') return

  if (order.credit_id) {
    await admin
      .from('referral_credits')
      .update({ used_order_id: order.id, used_at: new Date().toISOString() })
      .eq('id', order.credit_id)
      .is('used_order_id', null)
  }
  if (order.referral_code && order.discount_minor > 0) {
    const { data: owner } = await admin.from('referral_codes').select('user_id').eq('code', order.referral_code).maybeSingle()
    if (owner && owner.user_id !== order.user_id) {
      // Unique on source_order_id: a second call is a no-op.
      await admin
        .from('referral_credits')
        .insert({ user_id: owner.user_id, amount_minor: order.discount_minor, source_order_id: order.id })
    }
  }
}
