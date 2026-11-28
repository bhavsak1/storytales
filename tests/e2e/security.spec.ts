import { expect, test } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { OTHER, PARENT, anonKey, resetRateLimits, serviceClient, signIn, url } from './helpers/auth'

// S2 acceptance: the P0 holes from the review stay closed.

async function paidOrderFor(email: string) {
  const db = serviceClient()
  const { userId } = await signIn(email)
  const { data: order } = await db
    .from('orders')
    .insert({ user_id: userId, child_name: 'Asha', child_age: '4-5 years', interests: 'kites', theme: 'sky', payment_status: 'paid', status: 'ready', amount: 5000 })
    .select('id')
    .single()
  const { data: story } = await db
    .from('stories')
    .insert({ order_id: order!.id, title: 'Asha and the Kite', pages_json: [{ page: 1, text: 'Hi', scene: 'sky' }], status: 'complete' })
    .select('id')
    .single()
  return { orderId: order!.id as string, storyId: story!.id as string }
}

test('another parent cannot read my orders or stories', async ({ request }) => {
  const mine = await paidOrderFor(PARENT)
  const other = await signIn(OTHER)

  // Directly through the database API (RLS)
  const { data: orders } = await other.client.from('orders').select('id').eq('id', mine.orderId)
  expect(orders).toEqual([])
  const { data: stories } = await other.client.from('stories').select('id').eq('id', mine.storyId)
  expect(stories).toEqual([])

  // Through the app's API routes
  const pdf = await request.post('/api/generate-pdf', { headers: other.headers, data: { orderId: mine.orderId } })
  expect(pdf.status()).toBe(404)
  const dl = await request.get(`/api/books/${mine.storyId}/pdf`, { headers: other.headers, maxRedirects: 0 })
  expect(dl.status()).toBe(404)
  const retry = await request.post(`/api/orders/${mine.orderId}/retry`, { headers: other.headers })
  expect(retry.status()).toBe(404)
  const status = await request.get(`/api/orders/${mine.orderId}/status`, { headers: other.headers })
  expect(status.status()).toBe(404)

  // The owner can see their own
  const me = await signIn(PARENT)
  const { data: own } = await me.client.from('orders').select('id').eq('id', mine.orderId)
  expect(own).toHaveLength(1)
})

test('signed-in parents cannot write orders from the browser', async () => {
  const me = await signIn(PARENT)
  const { error } = await me.client
    .from('orders')
    .insert({ user_id: me.userId, child_name: 'X', payment_status: 'paid', status: 'paid' })
  expect(error).not.toBeNull()
})

test('retry refuses an unpaid order, and signed-out callers are refused', async ({ request }) => {
  const me = await signIn(PARENT)
  const order = await (
    await request.post('/api/create-order', {
      headers: me.headers,
      data: { childName: 'Ravi', age: '4-5 years', interests: 'trains', theme: 'hills', email: 'parent@test.local' },
    })
  ).json()
  const unpaid = await request.post(`/api/orders/${order.orderId}/retry`, { headers: me.headers })
  expect(unpaid.status()).toBe(402)

  for (const path of [`/api/orders/${order.orderId}/retry`, '/api/create-order', '/api/generate-preview', '/api/generate-pdf', '/api/verify-payment']) {
    const res = await request.post(path, { data: { orderId: order.orderId } })
    expect(res.status(), path).toBe(401)
  }
})

test('the 4th preview in a day is refused', async ({ request }) => {
  await resetRateLimits()
  const me = await signIn(PARENT)
  const body = { childName: 'Meera', age: '4-5 years', interests: 'elephants', theme: 'jungle', gender: 'Girl' }
  for (let i = 1; i <= 3; i++) {
    const res = await request.post('/api/generate-preview', { headers: me.headers, data: body, timeout: 60_000 })
    expect(res.status(), `preview ${i}`).toBe(200)
  }
  const fourth = await request.post('/api/generate-preview', { headers: me.headers, data: body })
  expect(fourth.status()).toBe(429)
  await resetRateLimits()
})

test('anonymous storage uploads fail', async () => {
  const anon = createClient(url, anonKey, { auth: { persistSession: false } })
  const file = new Blob(['x'], { type: 'image/png' })
  const a = await anon.storage.from('storybooks').upload(`probe-${Date.now()}.png`, file)
  expect(a.error).not.toBeNull()
  const b = await anon.storage.from('child-photos').upload(`probe-${Date.now()}.png`, file)
  expect(b.error).not.toBeNull()
  const c = await anon.storage.createBucket(`probe-${Date.now()}`)
  expect(c.error).not.toBeNull()
})

test('the storybooks bucket is no longer public', async ({ request }) => {
  const res = await request.get(`${url}/storage/v1/object/public/storybooks/anything.pdf`)
  expect(res.status()).toBeGreaterThanOrEqual(400)
})

test('a signed photo URL stops working after it expires', async ({ request }) => {
  const db = serviceClient()
  const path = `11111111-1111-1111-1111-111111111111/${Date.now()}-photo.png`
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  expect((await db.storage.from('child-photos').upload(path, png, { contentType: 'image/png' })).error).toBeNull()

  const { data } = await db.storage.from('child-photos').createSignedUrl(path, 2)
  expect((await request.get(data!.signedUrl)).status()).toBe(200)
  await new Promise((r) => setTimeout(r, 4000))
  expect((await request.get(data!.signedUrl)).status()).toBeGreaterThanOrEqual(400)
  await db.storage.from('child-photos').remove([path])
})

test('a photo check stores the photo privately under the parent', async ({ request }) => {
  await resetRateLimits()
  const me = await signIn(PARENT)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  expect((await request.post('/api/consent', { headers: me.headers, data: { agree: true } })).status()).toBe(200)
  const res = await request.post('/api/validate-photo', {
    headers: me.headers,
    multipart: { photo: { name: 'kid.png', mimeType: 'image/png', buffer: png } },
  })
  const data = await res.json()
  expect(data.valid, JSON.stringify(data)).toBe(true)
  expect(data.photoPath.startsWith(`${me.userId}/`)).toBe(true)
  expect(data.photoUrl).toContain('/storage/v1/object/sign/child-photos/')
})

test('test and unpaid generation routes are gone', async ({ request }) => {
  expect((await request.post('/api/generate', { data: {} })).status()).toBe(404)
  expect((await request.get('/api/test-story')).status()).toBe(404)
  expect((await request.get('/api/test-image')).status()).toBe(404)
})
