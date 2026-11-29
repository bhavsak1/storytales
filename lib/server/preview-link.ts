// Signed links that open something without a session: a guest's preview
// ("Email me the link", 24 hours) and a finished book for family ("Send to
// family", 90 days). HMAC-SHA256 with PREVIEW_LINK_SECRET over the purpose,
// the id and the expiry, so a link for one thing never opens another.
import crypto from 'crypto'

export type LinkPurpose = 'preview' | 'read' | 'voice'
export const FAMILY_LINK_DAYS = 90
/** A grandparent's recording link (S11). */
export const VOICE_LINK_DAYS = 14

function secret(): string {
  const s = process.env.PREVIEW_LINK_SECRET
  if (!s) throw new Error('PREVIEW_LINK_SECRET is not set')
  return s
}

function mac(purpose: LinkPurpose, id: string, exp: number): string {
  return crypto.createHmac('sha256', secret()).update(`${purpose}:${id}:${exp}`).digest('base64url')
}

export function signLink(purpose: LinkPurpose, id: string, expiresAt: Date): string {
  const exp = Math.floor(expiresAt.getTime() / 1000)
  return `${exp}.${mac(purpose, id, exp)}`
}

/** True if the token was made for this purpose and id and has not expired. */
export function verifyLink(purpose: LinkPurpose, id: string, token: unknown, now = new Date()): boolean {
  if (typeof token !== 'string') return false
  const [expRaw, sig] = token.split('.')
  const exp = Number(expRaw)
  if (!Number.isInteger(exp) || !sig || exp * 1000 <= now.getTime()) return false
  const want = Buffer.from(mac(purpose, id, exp))
  const got = Buffer.from(sig)
  return want.length === got.length && crypto.timingSafeEqual(want, got)
}

export const signPreviewLink = (orderId: string, expiresAt: Date) => signLink('preview', orderId, expiresAt)
export const verifyPreviewLink = (orderId: string, token: unknown, now = new Date()) =>
  verifyLink('preview', orderId, token, now)
