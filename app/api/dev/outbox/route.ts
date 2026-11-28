import { NextResponse } from 'next/server'
import { isMockMode } from '@/lib/config'
import { mockOutbox } from '@/lib/providers'

// Mock mode only: emails the app "sent", for tests to check.
export async function GET() {
  if (!isMockMode()) return new NextResponse('Not found', { status: 404 })
  return NextResponse.json({ emails: mockOutbox() })
}
