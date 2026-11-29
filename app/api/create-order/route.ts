import { NextResponse } from 'next/server'
import { getRazorpay } from '@/lib/providers'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, unauthorized } from '@/lib/server/auth'
import { parseOrderInput } from '@/lib/server/order-input'
import { getOwnOrder } from '@/lib/server/orders'
import { quote } from '@/lib/server/referrals'
import { getPrices } from '@/lib/server/prices'
import { currencyFor, regionFromRequest } from '@/lib/server/region'

// Creates the Razorpay order for a draft or previewed order. Pass the
// `orderId` from the preview so the paid book reuses the preview pages.
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()
    // A guest keeps their book under a real account: sign in before paying.
    if (user.is_anonymous) {
      return NextResponse.json({ error: 'Please sign in with Google or your email first.' }, { status: 401 })
    }

    const body = await request.json()
    const existing = body.orderId ? await getOwnOrder(user.id, body.orderId) : null
    // S12: a previewed order keeps the currency it was quoted in; a new order
    // (the v1 pages) takes the visitor's region. Colouring books stay in ₹.
    const currency =
      existing?.currency ??
      (body.bookType === 'coloringbook' ? 'INR' : currencyFor(regionFromRequest(request), await getPrices()))
    const input = await parseOrderInput(body, user.id, user.email, currency)
    if (!input.child_name) return NextResponse.json({ error: 'Child name is required.' }, { status: 400 })

    const admin = getAdminClient()
    let orderId: string
    if (existing) {
      if (!['draft', 'previewed'].includes(existing.status)) {
        return NextResponse.json({ error: 'This order is already paid.' }, { status: 409 })
      }
      // Keep the previewed story inputs; take the checkout fields from the form.
      const { error } = await admin
        .from('orders')
        .update({
          amount: input.amount,
          // Only fields the checkout actually sent; never blank out the
          // preview's choices (e.g. story length) with empty values.
          details: {
            ...existing.details,
            ...Object.fromEntries(Object.entries(input.details).filter(([, v]) => v !== '' && v !== null && v !== undefined)),
            photoPath: existing.details.photoPath ?? input.details.photoPath,
          },
        })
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

    // The price comes from the prices table; a friend's code (first book) or
    // an earned credit come off it. Both are checked on the server.
    const q = await quote(user.id, input.amount, body.referralCode, orderId, currency)
    const { error: priceError } = await admin
      .from('orders')
      .update({
        amount: q.total,
        referral_code: q.code,
        discount_minor: q.codeDiscount,
        credit_id: q.creditId,
        gift: body.gift === true,
      })
      .eq('id', orderId)
    if (priceError) throw new Error('price update failed')

    const razorpayOrder = await getRazorpay().orders.create({
      amount: q.total,
      // Razorpay international payments take USD, GBP and EUR in cents/pence.
      currency,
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
