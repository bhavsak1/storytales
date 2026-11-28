// Signed links to a guest's preview ("Email me the link"). The link works on
// any device until it expires, without the guest's session. HMAC-SHA256 with
// PREVIEW_LINK_SECRET; the expiry is part of what is signed.
import crypto from 'crypto'

function secret(): string {
  const s = process.env.PREVIEW_LINK_SECRET
  if (!s) throw new Error('PREVIEW_LINK_SECRET is not set')
  return s
}

function mac(orderId: string, exp: number): string {
  return crypto.createHmac('sha256', secret()).update(`preview:${orderId}:${exp}`).digest('base64url')
}

export function signPreviewLink(orderId: string, expiresAt: Date): string {
  const exp = Math.floor(expiresAt.getTime() / 1000)
  return `${exp}.${mac(orderId, exp)}`
}

/** True if the token was made for this order and has not expired. */
export function verifyPreviewLink(orderId: string, token: unknown, now = new Date()): boolean {
  if (typeof token !== 'string') return false
  const [expRaw, sig] = token.split('.')
  const exp = Number(expRaw)
  if (!Number.isInteger(exp) || !sig || exp * 1000 <= now.getTime()) return false
  const want = Buffer.from(mac(orderId, exp))
  const got = Buffer.from(sig)
  return want.length === got.length && crypto.timingSafeEqual(want, got)
}
