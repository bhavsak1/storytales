import { NextResponse } from 'next/server'
import { requestIp } from '@/lib/server/auth'
import { reportError } from '@/lib/server/errors'
import { consumeLimit } from '@/lib/server/rate-limit'

// Browser errors from app/error.tsx and app/global-error.tsx (S13). Open to
// anyone, so it is rate-limited per IP and everything is scrubbed.
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  if (!(await consumeLimit('clientError', [`ip:${requestIp(request)}`]))) return new NextResponse(null, { status: 204 })
  await reportError({
    source: 'browser',
    route: typeof body.path === 'string' ? body.path : '/',
    message: typeof body.message === 'string' ? body.message : 'Browser error',
    digest: typeof body.digest === 'string' ? body.digest : null,
  })
  return new NextResponse(null, { status: 204 })
}
