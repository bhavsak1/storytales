// Daily rate limits stored in Postgres (public.rate_limits). Keys are hashed,
// so the table never holds raw user ids or IP addresses.
import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { getAdminClient } from './admin'

export const LIMITS = {
  preview: 3,       // story + colouring previews per day
  photoCheck: 10,   // photo checks per day
  emailLink: 5,     // "Email me the link" per day
  consent: 20,      // photo consents per day
  voice: 200,       // voice recordings uploaded per book per day (S11)
  draft: 300,       // home-page draft saves per IP per day (debounced while typing)
  clientError: 30,  // browser error reports per IP per day (S13)
} as const

export type LimitBucket = keyof typeof LIMITS

export function hashKey(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex')
}

/**
 * Counts one use against every key (e.g. the user and their IP).
 * Returns false if any key is over the day's limit.
 */
export async function consumeLimit(bucket: LimitBucket, keys: string[]): Promise<boolean> {
  const admin = getAdminClient()
  let ok = true
  for (const raw of keys) {
    const { data, error } = await admin.rpc('consume_rate_limit', {
      p_bucket: bucket,
      p_key: hashKey(raw),
      p_limit: LIMITS[bucket],
    })
    if (error) throw new Error('Rate limit check failed')
    if (data !== true) ok = false
  }
  return ok
}

export function tooMany() {
  return NextResponse.json(
    { error: 'You have reached today’s limit. Please try again tomorrow.' },
    { status: 429 }
  )
}
