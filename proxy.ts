import { NextResponse, type NextRequest } from 'next/server'
import { REGION_COOKIE, regionFromCountry, type RegionCode } from '@/lib/regions'

// S12: remembers the visitor's region in a cookie, so the header's switcher,
// the prices and the preview all agree.
//  - First visit (no cookie): from the country Vercel detects.
//  - /us and /uk: those landing pages set their own region.
// It never overrides a region the visitor picked, except on /us and /uk.
const LANDING: Record<string, RegionCode> = { '/us': 'us', '/uk': 'uk' }
const YEAR = 60 * 60 * 24 * 365

export function proxy(request: NextRequest) {
  const landing = LANDING[request.nextUrl.pathname]
  const current = request.cookies.get(REGION_COOKIE)?.value
  const region = landing ?? (current ? null : regionFromCountry(request.headers.get('x-vercel-ip-country')))
  if (!region || region === current) return NextResponse.next()

  // Pass it to this request too, so the page renders in the same region.
  request.cookies.set(REGION_COOKIE, region)
  const res = NextResponse.next({ request: { headers: request.headers } })
  res.cookies.set(REGION_COOKIE, region, { path: '/', maxAge: YEAR, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' })
  return res
}

export const config = {
  matcher: [
    '/us',
    '/uk',
    {
      // Pages only (no API, static files or images), and only until the cookie exists.
      source: '/((?!api|_next/static|_next/image|mock|favicon.ico|.*\\.[a-z0-9]+$).*)',
      missing: [{ type: 'cookie', key: 'sg-region' }],
    },
  ],
}
