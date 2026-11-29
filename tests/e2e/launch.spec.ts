import { expect, test, type APIRequestContext } from '@playwright/test'
import { PARENT, resetRateLimits, serviceClient, sessionCookies, signIn } from './helpers/auth'

// S13: showcase shelf, funnel analytics, error monitoring and SEO files.

test.beforeEach(async () => resetRateLimits())

/** A paid, finished storybook for PARENT, made through the real API (mock AI and payment). */
async function readyBook(request: APIRequestContext, name: string): Promise<string> {
  const { headers } = await signIn(PARENT)
  const form = { childName: name, age: '4-5 years', gender: 'Girl', interests: 'kites', theme: 'the moon', storyLength: '6', photoPath: null }
  const preview = await (await request.post('/api/generate-preview', { headers, data: form, timeout: 60_000 })).json()
  const order = await (await request.post('/api/create-order', { headers, data: { ...form, orderId: preview.orderId } })).json()
  const { signature } = await (await request.post('/api/dev/mock-sign', { data: { orderId: order.razorpayOrderId, paymentId: `pay_${name}` } })).json()
  await request.post('/api/verify-payment', {
    headers,
    data: { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: `pay_${name}`, razorpay_signature: signature },
  })
  const db = serviceClient()
  await expect
    .poll(async () => (await db.from('orders').select('status').eq('id', order.orderId).single()).data?.status, { timeout: 90_000 })
    .toBe('ready')
  return order.orderId as string
}

test('the owner shelves a real book; anyone can read it, without the PDF, until it is taken off', async ({ browser, request }) => {
  const orderId = await readyBook(request, 'Tara')
  const spine = `Tara's Moon Kite ${Date.now() % 10000}`

  const owner = await browser.newContext()
  await owner.addCookies(await sessionCookies(PARENT)) // ADMIN_EMAILS=parent@test.local locally
  const admin = await owner.newPage()
  await admin.goto('/admin')
  await admin.getByRole('combobox', { name: /^Book/ }).selectOption(orderId)
  await admin.getByLabel('Spine title').fill(spine)
  await admin.getByRole('combobox', { name: /^Colour/ }).selectOption('plum')
  // The parent's yes is required (the server checks it too).
  await admin.getByRole('checkbox', { name: /The parent said yes/ }).check()
  await admin.getByRole('button', { name: 'Put on shelf' }).click()
  await expect(admin.getByRole('status').filter({ hasText: 'On the shelf.' })).toBeVisible()

  const visitor = await browser.newContext()
  const home = await visitor.newPage()
  await home.goto('/')
  await expect(home.getByRole('heading', { name: 'Real books, made here. Pull one out.' })).toBeVisible()
  await home.getByRole('link', { name: spine }).click()
  await expect(home).toHaveURL(new RegExp(`/read/${orderId}`))
  await expect(home.getByText(/page 1 of \d+/)).toBeVisible()
  await expect(home.getByRole('link', { name: 'PDF' })).toHaveCount(0)

  // Taken off the shelf: closed to strangers again.
  await admin.reload()
  await admin.getByRole('listitem').filter({ hasText: spine }).getByRole('button', { name: 'Take off the shelf' }).click()
  await expect(admin.getByRole('listitem').filter({ hasText: spine })).toHaveCount(0)
  expect((await home.request.get(`/api/read/${orderId}`)).status()).toBe(404)
  await owner.close()
  await visitor.close()
})

test('the funnel reaches analytics: start_preview, preview_ready, begin_checkout, purchase', async ({ browser }) => {
  const context = await browser.newContext()
  await context.addCookies(await sessionCookies(PARENT))
  // Stand in for Google Analytics and record what the site sends it.
  await context.addInitScript(() => {
    const w = window as unknown as { __events: unknown[]; gtag: (...a: unknown[]) => void }
    w.__events = JSON.parse(sessionStorage.getItem('__events') || '[]')
    w.gtag = (...a: unknown[]) => {
      if (a[0] !== 'event') return
      w.__events.push({ name: a[1], params: a[2] })
      sessionStorage.setItem('__events', JSON.stringify(w.__events))
    }
  })
  const page = await context.newPage()
  await page.goto('/')
  await page.getByLabel("Child's name").fill('Zoya')
  await page.getByLabel('Age (2 to 10)').fill('5')
  await page.getByRole('button', { name: /paint the first pages/i }).click()
  await page.getByRole('button', { name: /^Skip, draw Zoya/ }).click()
  await expect(page.getByRole('heading', { name: /Zoya's book · page 1/ })).toBeVisible({ timeout: 30_000 })
  await page.reload() // a reload doesn't count the preview twice
  await expect(page.getByRole('heading', { name: /Zoya's book · page 1/ })).toBeVisible()
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await page.locator('[data-component="page-corner"]').click()
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await expect(page).toHaveURL(/\/making/)

  const events = (await page.evaluate(() => (window as unknown as { __events: { name: string; params: Record<string, unknown> }[] }).__events))
    .filter((e) => ['start_preview', 'preview_ready', 'begin_checkout', 'purchase'].includes(e.name))
  expect(events.map((e) => e.name)).toEqual(['start_preview', 'preview_ready', 'begin_checkout', 'purchase'])
  expect(events[3].params).toMatchObject({ currency: 'INR' })
  expect(Number(events[3].params.value)).toBeGreaterThan(0)
  // Nothing personal goes to analytics.
  expect(JSON.stringify(events)).not.toMatch(/Zoya|@|[0-9a-f]{8}-[0-9a-f]{4}-/)
  await context.close()
})

test('a browser error is saved scrubbed, shown on /admin, and alerts the owner once an hour', async ({ request, browser }) => {
  // Start clean: the alert is once per route per hour, across runs too.
  await serviceClient().from('error_events').delete().eq('route', '/read/[id]')
  const route = `/read/${crypto.randomUUID()}`
  const report = (message: string) =>
    request.post('/api/client-error', { data: { path: `${route}?t=secret`, message, digest: 'abc123' } })
  expect((await report('Failed for mum@example.com on order 3f2a1b4c-1111-2222-3333-444455556666 https://x.supabase.co/photo.png')).status()).toBe(204)
  await report('Failed again')

  const { data } = await serviceClient().from('error_events').select('source, route, message, alerted').eq('route', '/read/[id]').order('created_at', { ascending: false }).limit(2)
  expect(data![1]).toMatchObject({ source: 'browser', route: '/read/[id]', message: 'Failed for [email] on order [id] [url]' })
  // One email per route per hour.
  expect(data!.filter((r) => r.alerted).length).toBeLessThanOrEqual(1)
  const { emails } = await (await request.get('/api/dev/outbox')).json()
  const alerts = emails.filter((e: { subject: string; to: string }) => e.subject === 'Site error on /read/[id]')
  expect(alerts.length).toBeGreaterThanOrEqual(1)
  expect(JSON.stringify(alerts)).not.toContain('mum@example.com')

  const owner = await browser.newContext()
  await owner.addCookies(await sessionCookies(PARENT))
  const admin = await owner.newPage()
  await admin.goto('/admin')
  await expect(admin.getByText('Failed for [email] on order [id] [url]').first()).toBeVisible()
  await expect(admin.getByTestId('funnel-Previews started')).toBeVisible()
  await owner.close()
})

test('robots, sitemap and structured data are in place', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  for (const path of ['/api/', '/checkout/', '/preview/', '/admin']) expect(robots).toContain(`Disallow: ${path}`)
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/)

  const sitemap = await (await request.get('/sitemap.xml')).text()
  for (const path of ['/us', '/uk', '/heritage', '/helpers', '/post']) expect(sitemap).toContain(`${path}</loc>`)

  const home = await (await request.get('/')).text()
  expect(home).toContain('"@type":"Organization"')
  expect(home).toContain('"@type":"Product"')
  const questions = await (await request.get('/questions')).text()
  expect(questions).toContain('"@type":"FAQPage"')
})
