import { expect, test } from '@playwright/test'
import { PARENT, resetRateLimits, serviceClient, signIn } from './helpers/auth'

// S9: Helper books. Each of the 8 topics makes a full book (mock AI) whose
// text uses the family's own words, with a reward chart on A4 and US Letter.

const TOPICS = [
  'potty-training',
  'brushing-teeth',
  'scared-of-the-dark',
  'new-baby-sibling',
  'first-day-of-school',
  'doctor-or-dentist',
  'sharing-and-turns',
  'moving-home',
]

test.beforeEach(async () => resetRateLimits())

test('the Helper home lists the 8 topics and each has its own page', async ({ page }) => {
  await page.goto('/helpers')
  await expect(page.getByRole('heading', { name: /what's hard right now/i })).toBeVisible()
  const cards = page.locator('#main').getByRole('link').filter({ hasText: /Ages \d–\d/ })
  await expect(cards).toHaveCount(8)
  await page.getByRole('link', { name: /Scared of the dark/ }).click()
  await expect(page).toHaveURL(/\/helpers\/scared-of-the-dark$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Scared of the dark' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'For grown-ups' })).toBeVisible()
  await expect(page.getByText('General guidance, not medical advice.').first()).toBeVisible()
  // No invented expert name (OI-05).
  await expect(page.getByText(/EXPERT NAME|Reviewed by/i)).toHaveCount(0)
})

test('a parent fills in their words and sees them in the free preview', async ({ page }) => {
  await page.goto('/helpers/potty-training')
  await page.getByLabel("Child's name").fill('Aarav')
  await page.getByLabel('Age (2 to 10)').fill('3')
  await page.getByLabel('The word your family uses').fill('susu')
  await page.getByLabel('Their comfort toy or thing').fill('Bholu the bear')
  await page.getByRole('button', { name: 'the loud flush' }).click()
  await expect(page.getByRole('textbox', { name: 'The tricky part' })).toHaveValue('the loud flush')
  await page.getByRole('button', { name: /paint the first pages/i }).click()

  await expect(page).toHaveURL(/\/start$/)
  await page.getByRole('button', { name: /^Skip, draw Aarav/ }).click()
  await expect(page.getByRole('heading', { name: /Aarav's book · page 1 of 6/ })).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('[data-family-word]').first()).toHaveText(/susu|Bholu the bear/i)
  await expect(page.getByText('your words, in the story ↑')).toBeVisible()

  const orderId = page.url().split('/preview/')[1].split('?')[0]
  const { data } = await serviceClient().from('orders').select('flavour, topic_slug, details').eq('id', orderId).single()
  expect(data).toMatchObject({ flavour: 'helper', topic_slug: 'potty-training' })
  expect(data!.details.helper).toMatchObject({ word: 'susu', comfort: 'Bholu the bear', worry: 'the loud flush' })

  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.locator('[data-component="page-corner"]')).toContainText('4 more pages + chart')

  // The preview is never a dead end: back to the Helper books, or home.
  const way = page.getByRole('navigation', { name: 'Leave this step' })
  await expect(way.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
  await way.getByRole('link', { name: /Helper books/ }).click()
  await expect(page).toHaveURL(/\/helpers$/)
})

for (const topic of TOPICS) {
  test(`${topic}: the paid book uses the family's words and has a chart for A4 and Letter`, async ({ request }) => {
    const { headers } = await signIn(PARENT)
    const helper = { topic, word: 'chhota kadam', comfort: 'Golu the elephant', worry: 'the first try', routine: 'after bath' }
    const form = { childName: 'Ira', age: '4-5 years', gender: '', storyLength: 'recommended', flavour: 'helper', helper, email: PARENT }

    const preview = await (await request.post('/api/generate-preview', { headers, data: form, timeout: 60_000 })).json()
    expect(preview.success, JSON.stringify(preview)).toBe(true)
    const order = await (await request.post('/api/create-order', { headers, data: { ...form, orderId: preview.orderId } })).json()
    expect(order.success, JSON.stringify(order)).toBe(true)
    const { signature } = await (
      await request.post('/api/dev/mock-sign', { data: { orderId: order.razorpayOrderId, paymentId: `pay_${topic}` } })
    ).json()
    const verify = await request.post('/api/verify-payment', {
      headers,
      data: { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: `pay_${topic}`, razorpay_signature: signature },
    })
    expect(verify.ok()).toBe(true)

    const db = serviceClient()
    await expect
      .poll(async () => (await db.from('orders').select('status').eq('id', order.orderId).single()).data?.status, {
        timeout: 90_000,
        intervals: [500, 1000, 2000],
      })
      .toBe('ready')

    const { data: story } = await db.from('stories').select('pages_json, pdf_url').eq('order_id', order.orderId).single()
    const pages = story!.pages_json as { text: string }[]
    expect(pages).toHaveLength(6)
    const text = pages.map((p) => p.text).join(' ')
    expect(text).toContain('chhota kadam')
    expect(text).toContain('Golu the elephant')

    // The book PDF includes the extras; the chart prints on both paper sizes.
    const pdf = await request.get(story!.pdf_url!, { headers })
    expect(pdf.status()).toBe(200)
    const sizes = { a4: [595, 842], letter: [612, 792] }
    for (const [size, box] of Object.entries(sizes)) {
      const chart = await request.get(`/api/orders/${order.orderId}/chart?size=${size}`, { headers })
      expect(chart.status()).toBe(200)
      expect(chart.headers()['content-type']).toContain('application/pdf')
      const m = (await chart.body()).toString('latin1').match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)
      expect(m && [Math.round(Number(m[1])), Math.round(Number(m[2]))]).toEqual(box)
    }

    // The reader shows the grown-ups page and the chart links.
    const read = await (await request.get(`/api/read/${order.orderId}`, { headers })).json()
    expect(read.helper.grownUps.length).toBeGreaterThan(2)
    expect(read.helper.grownUps.join(' ')).not.toContain('{child}')
  })
}

test('the chart is private: no link, no chart', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const { data } = await serviceClient().from('orders').select('id').eq('flavour', 'helper').eq('status', 'ready').limit(1)
  test.skip(!data?.length, 'needs a ready Helper book from the tests above')
  const id = data![0].id
  expect((await request.get(`/api/orders/${id}/chart`)).status()).toBe(404)
  expect((await request.get(`/api/orders/${id}/chart?t=forged`)).status()).toBe(404)
  expect((await request.get(`/api/orders/${id}/chart`, { headers })).status()).toBe(200)
})

test('an unknown topic is refused', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const res = await request.post('/api/generate-preview', {
    headers,
    data: { childName: 'Ira', age: '4-5 years', flavour: 'helper', helper: { topic: 'not-a-topic', word: 'x' } },
  })
  expect(res.status()).toBe(400)
})
