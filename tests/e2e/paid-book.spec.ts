import { expect, test } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

// The money path: order → payment → full book → PDF.
// Runs with mock AI and a mock Razorpay signature against local Supabase.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!

test('a paid order produces the full book and PDF', async ({ request }) => {
  const auth = createClient(url, anon)
  const { data: login, error } = await auth.auth.signInWithPassword({
    email: 'parent@test.local',
    password: 'test-password-123',
  })
  expect(error).toBeNull()
  const userId = login.user!.id

  const form = {
    childName: 'Meera',
    age: '4-5 years',
    gender: 'Girl',
    interests: 'elephants, mangoes',
    theme: 'floating islands',
    storyLength: '6',
    deliveryType: 'digital',
    dedication: '',
    userId,
    photoUrl: null,
    email: 'parent@test.local',
  }

  const order = await (await request.post('/api/create-order', { data: form })).json()
  expect(order.success).toBe(true)

  const { signature } = await (
    await request.post('/api/dev/mock-sign', {
      data: { orderId: order.razorpayOrderId, paymentId: 'pay_mock_e2e' },
    })
  ).json()

  const verifyRes = await request.post('/api/verify-payment', {
    headers: { origin: 'http://localhost:3000' },
    data: {
      ...form,
      orderId: order.orderId,
      razorpay_order_id: order.razorpayOrderId,
      razorpay_payment_id: 'pay_mock_e2e',
      razorpay_signature: signature,
    },
    timeout: 110_000,
  })
  const verify = await verifyRes.json()
  expect(verify.success, JSON.stringify(verify)).toBe(true)

  const db = createClient(url, service)
  const { data: row } = await db.from('orders').select('payment_status').eq('id', order.orderId).single()
  expect(row?.payment_status).toBe('paid')

  const { data: story } = await db.from('stories').select('id, title, pages_json').eq('order_id', order.orderId).single()
  expect(story?.title).toContain('Meera')
  expect((story?.pages_json as unknown[]).length).toBeGreaterThanOrEqual(4)

  const { count } = await db
    .from('illustrations')
    .select('id', { count: 'exact', head: true })
    .eq('order_id', order.orderId)
  expect(count).toBeGreaterThan(0)

  // PDF + email are produced asynchronously right after; allow a short wait.
  await expect
    .poll(async () => (await db.from('stories').select('pdf_url').eq('id', story!.id).single()).data?.pdf_url, {
      timeout: 60_000,
    })
    .toBeTruthy()

})

test('a bad payment signature does not mark the order paid', async ({ request }) => {
  const order = await (
    await request.post('/api/create-order', {
      data: { childName: 'Kabir', age: '6-7 years', interests: 'cricket', theme: 'space', userId: null, email: 'x@test.local' },
    })
  ).json()
  const res = await request.post('/api/verify-payment', {
    data: {
      orderId: order.orderId,
      razorpay_order_id: order.razorpayOrderId,
      razorpay_payment_id: 'pay_fake',
      razorpay_signature: 'not-a-real-signature',
    },
  })
  expect(res.status()).toBe(400)
  const db = createClient(url, service)
  const { data: row } = await db.from('orders').select('payment_status').eq('id', order.orderId).single()
  expect(row?.payment_status).toBe('pending')
})

// Known gap today: the confirmation email is sent by the browser after the book
// appears, so closing the tab means no email. S3 moves it to the server.
test.fixme('the confirmation email is sent even if the parent closes the tab', async () => {})
