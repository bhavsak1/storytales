import crypto from 'crypto'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { PARENT, resetRateLimits, serviceClient, signIn } from './helpers/auth'

// The money path: preview → order → payment → book made on the server →
// PDF → email. Mock AI, mock Razorpay, local Supabase, jobs run in-process.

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

type Headers = Record<string, string>

async function previewAndOrder(request: APIRequestContext, headers: Headers) {
  const preview = await (await request.post('/api/generate-preview', { headers, data: form, timeout: 60_000 })).json()
  expect(preview.success, JSON.stringify(preview)).toBe(true)
  expect(preview.orderId).toBeTruthy()
  const order = await (await request.post('/api/create-order', { headers, data: { ...form, orderId: preview.orderId } })).json()
  expect(order.success).toBe(true)
  expect(order.orderId).toBe(preview.orderId)
  return { preview, order }
}

function webhook(razorpayOrderId: string, paymentId: string, amount: number, event = 'payment.captured') {
  const body = JSON.stringify({
    event,
    payload: { payment: { entity: { id: paymentId, order_id: razorpayOrderId, amount, status: 'captured' } } },
  })
  const signature = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!).update(body).digest('hex')
  return { body, signature }
}

async function waitForStatus(orderId: string, want: string) {
  const db = serviceClient()
  await expect
    .poll(async () => (await db.from('orders').select('status').eq('id', orderId).single()).data?.status, {
      timeout: 90_000,
      intervals: [500, 1000, 2000],
    })
    .toBe(want)
}

test.beforeEach(async () => resetRateLimits())

test('a paid order produces the full book, PDF and email, keeping the preview pages', async ({ request }) => {
  const { headers, userId } = await signIn(PARENT)
  const { preview, order } = await previewAndOrder(request, headers)

  const { signature } = await (
    await request.post('/api/dev/mock-sign', { data: { orderId: order.razorpayOrderId, paymentId: 'pay_mock_e2e' } })
  ).json()
  const verify = await (
    await request.post('/api/verify-payment', {
      headers,
      data: { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: 'pay_mock_e2e', razorpay_signature: signature },
    })
  ).json()
  expect(verify.success, JSON.stringify(verify)).toBe(true)

  await waitForStatus(order.orderId, 'ready')

  const db = serviceClient()
  const { data: row } = await db.from('orders').select('*').eq('id', order.orderId).single()
  expect(row.payment_status).toBe('paid')
  expect(row.user_id).toBe(userId)
  for (const col of ['previewed_at', 'paid_at', 'generating_at', 'ready_at', 'email_sent_at']) expect(row[col], col).toBeTruthy()

  const { data: story } = await db.from('stories').select('id, title, pages_json, pdf_path, pdf_url').eq('order_id', order.orderId).single()
  const pages = story!.pages_json as { page: number; text: string }[]
  expect(pages.length).toBeGreaterThanOrEqual(4)
  // Paid pages 1–2 are identical to the preview (text and pictures).
  expect(pages.slice(0, 2).map((p) => p.text)).toEqual(preview.pages.map((p: { text: string }) => p.text))
  expect(story!.title).toBe(preview.title)
  const { data: ills } = await db.from('illustrations').select('page_number, image_url').eq('story_id', story!.id)
  for (const [i, url] of (preview.illustrations as (string | null)[]).entries()) {
    if (url) expect(ills!.find((r) => r.page_number === i + 1)?.image_url).toBe(url)
  }

  // Live status for the parent's screen
  const status = await (await request.get(`/api/orders/${order.orderId}/status`, { headers })).json()
  expect(status.status).toBe('ready')
  expect(status.story.pages.length).toBe(pages.length)

  // Owner download
  const pdf = await request.get(story!.pdf_url!, { headers })
  expect(pdf.status()).toBe(200)
  expect(pdf.headers()['content-type']).toContain('application/pdf')

  const { emails } = await (await request.get('/api/dev/outbox')).json()
  expect(emails.filter((e: { html: string }) => e.html.includes(story!.id))).toHaveLength(1)

  // S4: the order shows what it cost (preview + book).
  const { data: costs } = await db.from('order_costs').select('stage, cost_usd').eq('order_id', order.orderId)
  expect(new Set(costs!.map((c) => c.stage))).toEqual(new Set(['preview', 'book']))
  expect(costs!.reduce((s, c) => s + Number(c.cost_usd), 0)).toBeGreaterThan(0)
})

test('pay, close the browser: the webhook alone gets the book to ready and emailed', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const { order } = await previewAndOrder(request, headers)

  // No /api/verify-payment call: the parent closed the tab after paying.
  const { body, signature } = webhook(order.razorpayOrderId, 'pay_closed_tab', order.amount)
  const eventHeaders = { 'content-type': 'application/json', 'x-razorpay-signature': signature, 'x-razorpay-event-id': `evt_${order.orderId}` }
  const res = await request.post('/api/razorpay/webhook', { headers: eventHeaders, data: body })
  expect(res.status()).toBe(200)

  await waitForStatus(order.orderId, 'ready')

  // The same event again, and a second event type, do not generate twice.
  expect(await (await request.post('/api/razorpay/webhook', { headers: eventHeaders, data: body })).json()).toEqual({ duplicate: true })
  const other = webhook(order.razorpayOrderId, 'pay_closed_tab', order.amount, 'order.paid')
  await request.post('/api/razorpay/webhook', {
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': other.signature, 'x-razorpay-event-id': `evt2_${order.orderId}` },
    data: other.body,
  })

  const db = serviceClient()
  const { count } = await db.from('stories').select('id', { count: 'exact', head: true }).eq('order_id', order.orderId)
  expect(count).toBe(1)
  const { data: story } = await db.from('stories').select('id').eq('order_id', order.orderId).single()
  const { emails } = await (await request.get('/api/dev/outbox')).json()
  expect(emails.filter((e: { html: string; to: string }) => e.html.includes(story!.id) && e.to === 'parent@test.local')).toHaveLength(1)
})

test('a webhook with a bad signature or wrong amount does nothing', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const order = await (await request.post('/api/create-order', { headers, data: form })).json()

  const bad = await request.post('/api/razorpay/webhook', {
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': 'nope' },
    data: webhook(order.razorpayOrderId, 'pay_x', order.amount).body,
  })
  expect(bad.status()).toBe(400)

  const cheap = webhook(order.razorpayOrderId, 'pay_cheap', 100)
  await request.post('/api/razorpay/webhook', {
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': cheap.signature },
    data: cheap.body,
  })
  const { data: row } = await serviceClient().from('orders').select('payment_status, status').eq('id', order.orderId).single()
  expect(row).toEqual({ payment_status: 'pending', status: 'draft' })
})

test('a bad checkout signature does not mark the order paid', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const order = await (await request.post('/api/create-order', { headers, data: form })).json()
  const res = await request.post('/api/verify-payment', {
    headers,
    data: { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: 'pay_fake', razorpay_signature: 'not-a-real-signature' },
  })
  expect(res.status()).toBe(400)
  const { data: row } = await serviceClient().from('orders').select('payment_status').eq('id', order.orderId).single()
  expect(row?.payment_status).toBe('pending')
})

test('a failed book can be retried by its owner and reuses saved work', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const { order } = await previewAndOrder(request, headers)
  const { body, signature } = webhook(order.razorpayOrderId, `pay_retry_${order.orderId}`, order.amount)
  await request.post('/api/razorpay/webhook', { headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature }, data: body })
  await waitForStatus(order.orderId, 'ready')

  // Retry is refused unless the order failed.
  expect((await request.post(`/api/orders/${order.orderId}/retry`, { headers })).status()).toBe(409)

  const db = serviceClient()
  await db.from('orders').update({ status: 'failed' }).eq('id', order.orderId)
  const retry = await request.post(`/api/orders/${order.orderId}/retry`, { headers })
  expect(retry.status()).toBe(200)
  await waitForStatus(order.orderId, 'ready')

  const { data: row } = await db.from('orders').select('attempts').eq('id', order.orderId).single()
  expect(row?.attempts).toBe(1)
  const { count } = await db.from('stories').select('id', { count: 'exact', head: true }).eq('order_id', order.orderId)
  expect(count).toBe(1)
})
