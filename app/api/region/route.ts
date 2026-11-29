import { NextResponse } from 'next/server'
import { REGION_COOKIE, isRegion } from '@/lib/regions'

// The region and currency switcher (S12). Stores the choice in a cookie; it
// only changes currency, spelling and the default art style, never prices
// (those come from the prices table on the server).
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  if (!isRegion(body.region)) return NextResponse.json({ error: 'Unknown region.' }, { status: 400 })
  const res = NextResponse.json({ region: body.region })
  res.cookies.set(REGION_COOKIE, body.region, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  return res
}
