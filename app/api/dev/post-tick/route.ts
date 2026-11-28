import { NextResponse } from 'next/server'
import { isMockMode } from '@/lib/config'
import { deliverDuePosts } from '@/lib/server/posts'

// Mock mode only: delivers every post due by `now` (default: the real time),
// so tests and local demos don't wait for the clock or Inngest.
export async function POST(request: Request) {
  if (!isMockMode() || process.env.VERCEL_ENV === 'production') return new NextResponse('Not found', { status: 404 })
  const body = await request.json().catch(() => ({}))
  const now = body.now ? new Date(body.now) : new Date()
  if (Number.isNaN(now.getTime())) return NextResponse.json({ error: 'Bad time' }, { status: 400 })
  return NextResponse.json({ results: await deliverDuePosts(now) })
}
