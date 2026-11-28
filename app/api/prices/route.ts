import { NextResponse } from 'next/server'
import { getPrices } from '@/lib/server/prices'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({ prices: await getPrices() }, { headers: { 'cache-control': 'public, max-age=30' } })
}
