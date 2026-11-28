import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { isMockMode } from '@/lib/config'

// Mock mode only: signs a fake Razorpay payment the same way Razorpay does.
export async function POST(request: Request) {
  if (!isMockMode()) return new NextResponse('Not found', { status: 404 })
  const { orderId, paymentId } = await request.json()
  const signature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'mock_secret')
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  return NextResponse.json({ signature })
}
