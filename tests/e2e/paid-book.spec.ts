import { expect, test } from '@playwright/test'
import { PARENT, serviceClient, signIn } from './helpers/auth'

// The money path: order → payment → full book → PDF → email.
// Runs with mock AI and a mock Razorpay signature against local Supabase.

const form = {
  childName: 'Meera',
  age: '4-5 years',
  gender: 'Girl',
  interests: 'elephants, mangoes',
  theme: 'floating islands',
  storyLength: '6',
  deliveryType: 'digital',
  dedication: '',
  photoPath: null,
  email: 'parent@test.local',
}

test('a paid order produces the full book, PDF and email', async ({ request }) => {
  const { headers, userId } = await signIn(PARENT)

  const order = await (await request.post('/api/create-order', { headers, data: form })).json()
  expect(order.success).toBe(true)

  const { signature } = await (
    await request.post('/api/dev/mock-sign', {
      data: { orderId: order.razorpayOrderId, paymentId: 'pay_mock_e2e' },
    })
  ).json()

  const verifyRes = await request.post('/api/verify-payment', {
    headers,
    data: {
      razorpay_order_id: order.razorpayOrderId,
      razorpay_payment_id: 'pay_mock_e2e',
      razorpay_signature: signature,
    },
    timeout: 110_000,
  })
  const verify = await verifyRes.json()
  expect(verify.success, JSON.stringify(verify)).toBe(true)

  const db = serviceClient()
  const { data: row } = await db.from('orders').select('payment_status, status, user_id, amount').eq('id', order.orderId).single()
  expect(row?.payment_status).toBe('paid')
  expect(row?.status).toBe('complete')
  expect(row?.user_id).toBe(userId)
  expect(row?.amount).toBeGreaterThan(0)

  const { data: story } = await db.from('stories').select('id, title, pages_json, pdf_path, pdf_url').eq('order_id', order.orderId).single()
  expect(story?.title).toContain('Meera')
  expect((story?.pages_json as unknown[]).length).toBeGreaterThanOrEqual(4)
  expect(story?.pdf_path).toBe(`${userId}/${order.orderId}.pdf`)
  expect(story?.pdf_url).toBe(`/api/books/${story!.id}/pdf`)

  const { count } = await db.from('illustrations').select('id', { count: 'exact', head: true }).eq('order_id', order.orderId)
  expect(count).toBeGreaterThan(0)

  // Owner download: redirects to a signed URL that serves the PDF.
  const pdf = await request.get(story!.pdf_url!, { headers })
  expect(pdf.status()).toBe(200)
  expect(pdf.headers()['content-type']).toContain('application/pdf')

  // Email is now sent by the server, to the address saved on the order.
  const { emails } = await (await request.get('/api/dev/outbox')).json()
  expect(emails.some((e: { to: string; html: string }) => e.to === 'parent@test.local' && e.html.includes(story!.id))).toBe(true)

  // Paying once can't generate twice.
  const again = await request.post('/api/verify-payment', {
    headers,
    data: { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: 'pay_mock_e2e', razorpay_signature: signature },
  })
  expect(again.status()).toBe(409)
})

test('a bad payment signature does not mark the order paid', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const order = await (
    await request.post('/api/create-order', {
      headers,
      data: { childName: 'Kabir', age: '6-7 years', interests: 'cricket', theme: 'space', email: 'x@test.local' },
    })
  ).json()
  const res = await request.post('/api/verify-payment', {
    headers,
    data: {
      razorpay_order_id: order.razorpayOrderId,
      razorpay_payment_id: 'pay_fake',
      razorpay_signature: 'not-a-real-signature',
    },
  })
  expect(res.status()).toBe(400)
  const { data: row } = await serviceClient().from('orders').select('payment_status').eq('id', order.orderId).single()
  expect(row?.payment_status).toBe('pending')
})

// Known gap: generation still runs inside the payment request, so closing the
// tab mid-payment can stop it. S3 moves it to a webhook + Inngest job.
test.fixme('the book is still made if the parent closes the tab', async () => {})
