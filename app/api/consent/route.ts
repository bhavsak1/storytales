import { NextResponse } from 'next/server'
import { getRequestUser, requestIp, unauthorized } from '@/lib/server/auth'
import { recordPhotoConsent } from '@/lib/server/consent'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'
import { REGIONS } from '@/lib/regions'
import { regionFromRequest } from '@/lib/server/region'

// Records that a parent or guardian agreed to the use of their child's photo.
// Must happen before any upload (validate-photo checks for it).
export async function POST(request: Request) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const body = await request.json().catch(() => ({}))
  if (body.agree !== true) return NextResponse.json({ error: 'Consent is needed to use a photo.' }, { status: 400 })
  if (!(await consumeLimit('consent', [`user:${user.id}`, `ip:${requestIp(request)}`]))) return tooMany()
  // S12: saved with the law whose wording the parent saw (same region cookie as the page).
  const ok = await recordPhotoConsent(user.id, REGIONS[regionFromRequest(request)].privacyLaw)
  if (!ok) return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 })
  return NextResponse.json({ recorded: true })
}
