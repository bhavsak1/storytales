import { expect, test, type APIRequestContext } from '@playwright/test'
import { OTHER, PARENT, resetRateLimits, serviceClient, signIn } from './helpers/auth'
import { utcToZoned } from '../../lib/post'

// S10 StoryGennie Post: a post scheduled 5 minutes ahead arrives on time,
// edits before then change what arrives, and a cancelled post isn't sent.
// /api/dev/post-tick runs delivery as if it were a given time (mock mode).

type Headers = Record<string, string>
const TZ = 'Asia/Kolkata'

test.beforeEach(async () => resetRateLimits())

/** Minutes from now, rounded up to the next whole minute (inputs are HH:MM). */
function ahead(minutes: number) {
  const at = new Date(Math.ceil((Date.now() + minutes * 60000) / 60000) * 60000)
  return { at, ...utcToZoned(at, TZ) }
}

async function emailsTo(request: APIRequestContext, to: string) {
  const { emails } = await (await request.get('/api/dev/outbox')).json()
  return (emails as { to: string; subject: string; html: string }[]).filter((e) => e.to === to)
}

async function tick(request: APIRequestContext, at: Date) {
  const res = await request.post('/api/dev/post-tick', { data: { now: at.toISOString() } })
  expect(res.ok()).toBe(true)
  return (await res.json()).results as Record<string, string>
}

async function paidPost(request: APIRequestContext, headers: Headers, recipient: string, minutes = 6) {
  const when = ahead(minutes)
  const post = { occasion: 'diwali', from: 'Nani', note: 'Happy Diwali!', recipient, date: when.date, time: when.time, timeZone: TZ }
  const form = { childName: 'Meera', age: '4-5 years', interests: 'elephants', storyLength: 'recommended', flavour: 'post', post, email: PARENT }
  const preview = await (await request.post('/api/generate-preview', { headers, data: form, timeout: 60_000 })).json()
  expect(preview.success, JSON.stringify(preview)).toBe(true)
  const order = await (await request.post('/api/create-order', { headers, data: { ...form, orderId: preview.orderId } })).json()
  expect(order.success, JSON.stringify(order)).toBe(true)
  const pay = `pay_post_${preview.orderId.slice(0, 8)}`
  const { signature } = await (await request.post('/api/dev/mock-sign', { data: { orderId: order.razorpayOrderId, paymentId: pay } })).json()
  expect((await request.post('/api/verify-payment', { headers, data: { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: pay, razorpay_signature: signature } })).ok()).toBe(true)
  const db = serviceClient()
  await expect
    .poll(async () => (await db.from('orders').select('status').eq('id', preview.orderId).single()).data?.status, { timeout: 90_000 })
    .toBe('ready')
  return { orderId: preview.orderId as string, at: when.at }
}

test('a parent picks a moment, addresses it and sees the postmark at checkout', async ({ page }) => {
  await page.goto('/post')
  await expect(page.getByRole('heading', { name: /what's the moment/i })).toBeVisible()
  await expect(page.locator('#main').getByRole('link').filter({ hasText: /Diwali|birthday|school/i })).not.toHaveCount(0)
  await page.getByRole('link', { name: /^Diwali/ }).click()
  await expect(page.getByRole('heading', { name: 'Address the story' })).toBeVisible()

  const when = ahead(60)
  await page.getByLabel('To', { exact: true }).fill('Meera')
  await page.getByLabel('Age').fill('5')
  await page.getByLabel('From', { exact: true }).fill('Nani')
  await page.getByLabel('Loves').fill('elephants')
  await page.getByLabel('Deliver to this email').fill('family-ui@example.test')
  await page.getByLabel('Delivery date').fill(when.date)
  await page.getByRole('button', { name: 'Bedtime' }).click()
  await expect(page.getByLabel('Delivery time')).toHaveValue('19:30')
  await page.getByLabel('Delivery time').fill(when.time)
  await expect(page.getByLabel('Time zone')).toHaveValue(TZ)
  await page.getByRole('button', { name: /write the first pages/i }).click()

  await expect(page).toHaveURL(/\/start$/)
  await page.getByRole('button', { name: /^Skip, draw Meera/ }).click()
  await expect(page.getByRole('heading', { name: /Meera's book · page 1/ })).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await page.locator('[data-component="page-corner"]').click()
  await expect(page.getByTestId('postmark')).toContainText('From Nani')
  await expect(page.getByTestId('postmark')).toContainText('family-ui@example.test')
})

test('a post scheduled 5 minutes ahead arrives on time, once', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const to = `family-${Date.now()}@example.test`
  const { orderId, at } = await paidPost(request, headers, to, 5)

  await tick(request, new Date(at.getTime() - 60_000))
  expect(await emailsTo(request, to)).toHaveLength(0)

  const results = await tick(request, at)
  expect(Object.values(results)).toContain('sent')
  const mail = await emailsTo(request, to)
  expect(mail).toHaveLength(1)
  expect(mail[0].subject).toBe('Nani posted Meera a story')
  expect(mail[0].html).toContain('Happy Diwali!')

  await tick(request, new Date(at.getTime() + 60_000))
  expect(await emailsTo(request, to)).toHaveLength(1)

  // The family opens it with the private link from the email.
  const link = new URL(mail[0].html.match(/href="([^"]+\/post\/open\/[^"]+)"/)![1])
  const opened = await request.get(`/api/posts/${orderId}/open${link.search}`)
  expect(opened.status()).toBe(200)
  expect(await opened.json()).toMatchObject({ toName: 'Meera', fromName: 'Nani', occasion: 'Diwali' })
  expect((await request.get(`/api/read/${orderId}${link.search}`)).status()).toBe(200)
  expect((await request.get(`/api/posts/${orderId}/open`)).status()).toBe(404)

  // Once it has gone, it can't be changed.
  const late = ahead(30)
  const edit = await request.patch(`/api/posts/${orderId}`, { headers, data: { from: 'Nana', recipient: to, date: late.date, time: late.time, timeZone: TZ } })
  expect(edit.status()).toBe(409)
})

test('edits before the time change what arrives', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const first = `first-${Date.now()}@example.test`
  const second = `second-${Date.now()}@example.test`
  const { orderId, at } = await paidPost(request, headers, first, 6)

  const later = ahead(12)
  const edit = await request.patch(`/api/posts/${orderId}`, {
    headers,
    data: { from: 'Nana', note: 'Shubh Deepavali', recipient: second, date: later.date, time: later.time, timeZone: TZ },
  })
  expect(edit.status(), await edit.text()).toBe(200)

  await tick(request, at)
  expect(await emailsTo(request, first)).toHaveLength(0)
  expect(await emailsTo(request, second)).toHaveLength(0)

  await tick(request, later.at)
  expect(await emailsTo(request, first)).toHaveLength(0)
  const mail = await emailsTo(request, second)
  expect(mail).toHaveLength(1)
  expect(mail[0].subject).toBe('Nana posted Meera a story')
  expect(mail[0].html).toContain('Shubh Deepavali')
})

test('a cancelled post is not sent, and only its owner can change it', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const other = await signIn(OTHER)
  const to = `cancel-${Date.now()}@example.test`
  const { orderId, at } = await paidPost(request, headers, to, 6)

  expect((await request.get(`/api/posts/${orderId}`, { headers: other.headers })).status()).toBe(404)
  expect((await request.delete(`/api/posts/${orderId}`, { headers: other.headers })).status()).toBe(404)
  expect((await request.get(`/api/posts/${orderId}`)).status()).toBe(401)

  expect((await request.delete(`/api/posts/${orderId}`, { headers })).status()).toBe(200)
  await tick(request, new Date(at.getTime() + 5 * 60_000))
  expect(await emailsTo(request, to)).toHaveLength(0)
  const { data } = await serviceClient().from('post_deliveries').select('status').eq('order_id', orderId).single()
  expect(data!.status).toBe('cancelled')
})

test('a post needs a time at least 5 minutes ahead and an email', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const soon = ahead(1)
  const base = { childName: 'Meera', age: '4-5 years', flavour: 'post' }
  const tooSoon = await request.post('/api/generate-preview', {
    headers,
    data: { ...base, post: { occasion: 'birthday', from: 'Nani', recipient: 'x@example.test', date: soon.date, time: soon.time, timeZone: TZ } },
  })
  expect(tooSoon.status()).toBe(400)
  const later = ahead(30)
  const noEmail = await request.post('/api/generate-preview', {
    headers,
    data: { ...base, post: { occasion: 'birthday', from: 'Nani', recipient: 'nope', date: later.date, time: later.time, timeZone: TZ } },
  })
  expect(noEmail.status()).toBe(400)
})
