import crypto from 'crypto'
import { expect, test, type Page } from '@playwright/test'
import { PARENT, resetRateLimits, serviceClient, sessionCookies, signIn } from './helpers/auth'

// S12: regions and currencies, paid with Razorpay only. Local test prices
// (supabase/seed.sql): USD and GBP live at 1000 minor units; EUR coming soon.

test.beforeEach(async () => resetRateLimits())

async function preview(page: Page, name: string) {
  await page.getByLabel("Child's name").fill(name)
  await page.getByLabel('Age (2 to 10)').fill('5')
  await page.getByRole('button', { name: /paint the first pages/i }).click()
}

async function skipPhotoAndWait(page: Page, name: string) {
  await page.getByRole('button', { name: new RegExp(`^Skip, draw ${name}`) }).click()
  await expect(page.getByRole('heading', { name: new RegExp(`${name}'s book · page 1`) })).toBeVisible({ timeout: 30_000 })
  return page.url().split('/preview/')[1].split('?')[0]
}

test('a US visitor sees dollars, pays by card, and gets a US-English book in Modern Bold', async ({ browser }) => {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-vercel-ip-country': 'US' } })
  await context.addCookies(await sessionCookies(PARENT))
  const page = await context.newPage()

  await page.goto('/')
  await expect(page.getByRole('button', { name: /region and currency: United States, USD/ })).toContainText('US · $')
  await expect(page.getByText('Keep the whole book for $10.')).toBeVisible()

  await preview(page, 'Sam')
  // The photo sheet: COPPA wording and the region's default picture style.
  await expect(page.getByText(/Children's Online Privacy Protection Act \(COPPA\)/)).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Modern Bold' })).toBeChecked()
  const orderId = await skipPhotoAndWait(page, 'Sam')

  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await page.locator('[data-component="page-corner"]').click()
  await expect(page.getByText('This book belongs to')).toBeVisible()
  await expect(page.getByText('Cards in USD via Razorpay')).toBeVisible()
  await page.getByRole('button', { name: 'Pay $10 & turn the page' }).click()
  await expect(page).toHaveURL(new RegExp(`/books/${orderId}/making`))

  const db = serviceClient()
  await expect
    .poll(async () => (await db.from('orders').select('status').eq('id', orderId).single()).data?.status, { timeout: 90_000 })
    .toBe('ready')
  const { data: order } = await db.from('orders').select('region, currency, amount, art_style, payment_status').eq('id', orderId).single()
  expect(order).toMatchObject({ region: 'us', currency: 'USD', amount: 1000, art_style: 'modern-bold', payment_status: 'paid' })
  const { data: story } = await db.from('stories').select('pages_json').eq('order_id', orderId).single()
  const text = (story!.pages_json as { text: string }[]).map((p) => p.text).join(' ')
  expect(text).toContain('Mom')
  expect(text).toContain('favorite')
  await context.close()
})

test('the switcher changes the currency; a region without a live price stays in rupees', async ({ page }) => {
  await page.goto('/')
  const pill = page.getByRole('button', { name: /region and currency/ })
  await expect(pill).toContainText('IN · ₹')
  await expect(page.getByText(/Keep the whole book for ₹/)).toBeVisible()

  await pill.click()
  await page.getByRole('button', { name: /United Kingdom/ }).click()
  await expect(pill).toContainText('UK · £')
  await expect(page.getByText('Keep the whole book for £10.')).toBeVisible()
  expect((await page.context().cookies()).find((c) => c.name === 'sg-region')?.value).toBe('uk')

  await pill.click()
  await page.getByRole('button', { name: /Europe/ }).click()
  await expect(pill).toContainText('EU · €')
  // EUR is still "coming soon" locally, so Europe is charged in ₹ for now.
  await expect(page.getByText(/Keep the whole book for ₹/)).toBeVisible()
})

test('the /uk page is in pounds and sets the UK region for the rest of the visit', async ({ page }) => {
  await page.goto('/uk')
  await expect(page.getByRole('heading', { level: 1, name: /child is the hero/ })).toBeVisible()
  await expect(page.getByTestId('region-facts')).toHaveText(/Written in British English · painted in Soft Watercolour · £10 for the whole book/)
  await expect(page.getByRole('button', { name: /region and currency/ })).toContainText('UK · £')
  await page.goto('/heritage')
  await expect(page.getByText('Keep it for £10 · instant, no shipping')).toBeVisible()
  // GDPR: no Google Analytics script for UK visitors.
  expect(await page.locator('script[src*="googletagmanager"]').count()).toBe(0)
})

test('a dollar order: Razorpay is asked for USD, codes are ₹ only, and a ₹ payment cannot settle it', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const us = { ...headers, cookie: 'sg-region=us' }
  const form = { childName: 'Ava', age: '4-5 years', gender: 'Girl', interests: 'trains', theme: 'the moon', storyLength: '6', photoPath: null }
  const preview = await (await request.post('/api/generate-preview', { headers: us, data: form, timeout: 60_000 })).json()
  expect(preview.success, JSON.stringify(preview)).toBe(true)

  const quote = await (await request.get(`/api/orders/${preview.orderId}/quote?code=ANYCODE-AB12`, { headers })).json()
  expect(quote).toMatchObject({ currency: 'USD', total: 1000, codeDiscount: 0, codeNote: 'Friend’s codes work on ₹ books for now.' })
  expect(quote.label.total).toBe('$10')

  // The order keeps its currency even if the region cookie changes later.
  const order = await (await request.post('/api/create-order', { headers: { ...headers, cookie: 'sg-region=in' }, data: { ...form, orderId: preview.orderId } })).json()
  expect(order).toMatchObject({ success: true, currency: 'USD', amount: 1000 })

  // Same number, wrong currency: ignored.
  const body = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: { id: 'pay_wrong_ccy', order_id: order.razorpayOrderId, amount: 1000, currency: 'INR', status: 'captured' } } },
  })
  const signature = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!).update(body).digest('hex')
  const res = await request.post('/api/razorpay/webhook', {
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature, 'x-razorpay-event-id': `evt_ccy_${order.orderId}` },
    data: body,
  })
  expect(await res.json()).toEqual({ ignored: true })
  const { data: row } = await serviceClient().from('orders').select('status, payment_status').eq('id', order.orderId).single()
  expect(row).toMatchObject({ status: 'previewed', payment_status: 'pending' })
})

test('photo consent is saved with the privacy law the parent saw', async ({ request }) => {
  const { headers, userId } = await signIn(PARENT)
  const res = await request.post('/api/consent', { headers: { ...headers, cookie: 'sg-region=eu' }, data: { agree: true } })
  expect(res.status()).toBe(200)
  const { data } = await serviceClient()
    .from('photo_consents')
    .select('law, policy_version')
    .eq('user_id', userId)
    .order('consented_at', { ascending: false })
    .limit(1)
    .single()
  expect(data).toEqual({ law: 'GDPR', policy_version: '2026-11-29' })
})
