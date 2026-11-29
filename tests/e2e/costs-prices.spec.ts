import { expect, test } from '@playwright/test'
import { OTHER, PARENT, resetRateLimits, serviceClient, sessionCookies, signIn } from './helpers/auth'

// S4: every generated order has a cost; prices come from the prices table.

test.beforeEach(async () => resetRateLimits())

test('a preview records its cost against the order', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const preview = await (
    await request.post('/api/generate-preview', {
      headers,
      data: { childName: 'Meera', age: '4-5 years', interests: 'kites', theme: 'sky', gender: 'Girl' },
      timeout: 60_000,
    })
  ).json()
  expect(preview.success).toBe(true)

  const { data: costs } = await serviceClient().from('order_costs').select('*').eq('order_id', preview.orderId)
  expect(costs!.some((c) => c.provider === 'claude' && c.stage === 'preview' && c.input_tokens > 0)).toBe(true)
  expect(costs!.some((c) => c.provider === 'image' && c.images > 0 && Number(c.cost_usd) > 0)).toBe(true)
})

test('changing a price in the table changes the site and the charge, without a deploy', async ({ request, page }) => {
  const db = serviceClient()
  const product = 'storybook_digital'
  const { data: before } = await db.from('prices').select('amount_minor').eq('product', product).eq('currency', 'INR').single()

  try {
    await db.from('prices').update({ amount_minor: 14900 }).eq('product', product).eq('currency', 'INR')

    const { prices } = await (await request.get('/api/prices')).json()
    expect(prices.find((p: { product: string; currency: string }) => p.product === product && p.currency === 'INR').amount_minor).toBe(14900)

    const { headers } = await signIn(PARENT)
    const order = await (
      await request.post('/api/create-order', {
        headers,
        data: { childName: 'Kabir', age: '6-7 years', interests: 'cricket', theme: 'space', amount: 1 },
      })
    ).json()
    expect(order.amount).toBe(14900)

    await page.goto('/')
    await expect(page.getByText('₹149').first()).toBeVisible()
  } finally {
    await db.from('prices').update({ amount_minor: before!.amount_minor }).eq('product', product).eq('currency', 'INR')
  }
})

test('a product marked coming soon cannot be bought', async ({ request }) => {
  const db = serviceClient()
  await db.from('prices').update({ coming_soon: true }).eq('product', 'colorbook_digital')
  try {
    const { headers } = await signIn(PARENT)
    const res = await request.post('/api/create-order', {
      headers,
      data: { childName: 'Asha', bookType: 'coloringbook', mode: 'abc', age: '3-4 years', interests: 'cats' },
    })
    expect(res.status()).toBe(500)
  } finally {
    await db.from('prices').update({ coming_soon: false }).eq('product', 'colorbook_digital')
  }
})

test('the admin page is owner-only and shows costs', async ({ browser }) => {
  const owner = await browser.newContext()
  await owner.addCookies(await sessionCookies(PARENT)) // ADMIN_EMAILS=parent@test.local locally
  const page = await owner.newPage()
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Orders and costs' })).toBeVisible()
  await expect(page.getByTestId('cost').filter({ hasText: '₹' }).first()).toBeVisible()
  await owner.close()

  const other = await browser.newContext()
  await other.addCookies(await sessionCookies(OTHER))
  const res = await (await other.newPage()).goto('/admin')
  expect(res?.status()).toBe(404)
  await other.close()

  const anon = await browser.newContext()
  expect((await (await anon.newPage()).goto('/admin'))?.status()).toBe(404)
  await anon.close()
})
