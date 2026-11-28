import { NextResponse } from 'next/server'
import { getRazorpay } from '@/lib/providers'
import { COLORBOOK_PLAN, getActivePlan } from '@/lib/pricing'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { isOwnPhotoPath } from '@/lib/server/storage'

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()

    const body = await request.json()
    const bookType = body.bookType === 'coloringbook' ? 'coloringbook' : 'storybook'
    const childName = str(body.childName, 60)
    if (!childName) return NextResponse.json({ error: 'Child name is required.' }, { status: 400 })

    // The price always comes from the server, never from the browser.
    const amountPaise = bookType === 'coloringbook' ? COLORBOOK_PLAN.amountPaise : getActivePlan().amountPaise
    const mode = body.mode === '123' ? '123' : 'abc'

    const admin = getAdminClient()
    const { data: order, error: orderError } = await admin
      .from('orders')
      .insert({
        user_id: user.id,
        child_name: childName,
        child_age: str(body.age, 40),
        interests: str(body.interests, 300),
        theme: bookType === 'coloringbook' ? (mode === 'abc' ? 'ABC Adventure' : '123 World') : str(body.theme, 200),
        delivery_type: 'digital',
        book_type: bookType,
        status: 'pending',
        amount: amountPaise,
        payment_status: 'pending',
        details: {
          gender: str(body.gender, 40),
          storyLength: str(body.storyLength, 10),
          dedication: str(body.dedication, 500),
          email: str(body.email, 200) || user.email || '',
          photoPath: isOwnPhotoPath(user.id, body.photoPath) ? body.photoPath : null,
          ...(bookType === 'coloringbook' ? { mode, pageCount: Number(body.pageCount) || 26 } : {}),
        },
      })
      .select('id')
      .single()

    if (orderError || !order) {
      console.error('Order creation failed:', orderError?.code)
      return NextResponse.json({ error: 'Could not create the order.' }, { status: 500 })
    }

    const razorpayOrder = await getRazorpay().orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `SG-${String(order.id).substring(0, 36)}`,
      notes: { orderId: String(order.id) },
    })

    await admin.from('orders').update({ razorpay_order_id: razorpayOrder.id }).eq('id', order.id)

    return NextResponse.json({
      success: true,
      orderId: order.id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    })
  } catch (error) {
    console.error('Create order failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Could not create the order.' }, { status: 500 })
  }
}
