import { NextResponse } from 'next/server'
import { getRazorpay } from '@/lib/providers'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { parseOrderInput } from '@/lib/server/order-input'
import { getOwnOrder } from '@/lib/server/orders'

// Creates the Razorpay order for a draft or previewed order. Pass the
// `orderId` from the preview so the paid book reuses the preview pages.
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()

    const body = await request.json()
    const input = await parseOrderInput(body, user.id, user.email)
    if (!input.child_name) return NextResponse.json({ error: 'Child name is required.' }, { status: 400 })

    const admin = getAdminClient()
    let orderId: string
    const existing = body.orderId ? await getOwnOrder(user.id, body.orderId) : null
    if (existing) {
      if (!['draft', 'previewed'].includes(existing.status)) {
        return NextResponse.json({ error: 'This order is already paid.' }, { status: 409 })
      }
      // Keep the previewed story inputs; take the checkout fields from the form.
      const { error } = await admin
        .from('orders')
        .update({ amount: input.amount, details: { ...existing.details, ...input.details, photoPath: existing.details.photoPath ?? input.details.photoPath } })
        .eq('id', existing.id)
      if (error) throw new Error('update failed')
      orderId = existing.id
    } else {
      const { data, error } = await admin
        .from('orders')
        .insert({ ...input, status: 'draft', payment_status: 'pending' })
        .select('id')
        .single()
      if (error || !data) throw new Error('insert failed')
      orderId = data.id
    }

    const { data: order } = await admin.from('orders').select('amount').eq('id', orderId).single()
    const razorpayOrder = await getRazorpay().orders.create({
      amount: order!.amount,
      currency: 'INR',
      receipt: `SG-${orderId.substring(0, 36)}`,
      notes: { orderId },
    })
    await admin.from('orders').update({ razorpay_order_id: razorpayOrder.id }).eq('id', orderId)

    return NextResponse.json({
      success: true,
      orderId,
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
