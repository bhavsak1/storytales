import crypto from 'crypto'

function safeEqualHex(expected: string, given: unknown): boolean {
  const a = Buffer.from(expected)
  const b = Buffer.from(String(given ?? ''))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

/** Checkout handler signature: HMAC(order_id|payment_id, key secret). */
export function validCheckoutSignature(orderId: string, paymentId: string, signature: unknown): boolean {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  return safeEqualHex(expected, signature)
}

/** Webhook signature: HMAC(raw body, webhook secret). */
export function validWebhookSignature(rawBody: string, signature: unknown): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  return safeEqualHex(expected, signature)
}
