import { expect, test } from '@playwright/test'
import { PARENT, resetRateLimits, serviceClient, signIn } from './helpers/auth'
import { readyHeritageBook } from './helpers/heritage'

// S11: a grandparent records the story from a phone link, line by line.
// Chromium's fake microphone stands in for a real one.
test.use({
  permissions: ['microphone'],
  launchOptions: {
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
})

test.beforeEach(async () => resetRateLimits())

test('a grandparent records pages from the link, no sign-in', async ({ page, request }) => {
  const { headers } = await signIn(PARENT)
  const { pay } = await readyHeritageBook(request, headers, 'ta')
  const orderId = await pay()
  const { url } = await (await request.post(`/api/orders/${orderId}/voice-link`, { headers })).json()
  expect(url).toMatch(/\/voice\/.+\?t=/)
  expect((await request.post(`/api/orders/${orderId}/voice-link`)).status()).toBe(401)

  const link = new URL(url)
  await page.goto(link.pathname + link.search)
  await expect(page.getByRole('heading', { name: 'Read this line to Meera' })).toBeVisible()
  await expect(page.locator('[data-line="script"]')).toHaveAttribute('lang', 'ta')

  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await expect(page.getByText(/Recording… 0:0/)).toBeVisible()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: /Stop/ }).click()
  await expect(page.getByLabel('Listen back')).toBeVisible()
  await page.getByRole('button', { name: /Save, next line/ }).click()
  await expect(page.getByText(/page 2 of/)).toBeVisible()
  await expect(page.getByText(/1 of \d+ pages recorded/)).toBeVisible()

  const db = serviceClient()
  const { data } = await db.from('voice_recordings').select('page, path, duration_ms').eq('order_id', orderId)
  expect(data).toHaveLength(1)
  expect(data![0].page).toBe(1)
  expect(data![0].duration_ms).toBeGreaterThan(1000)
  const { data: file } = await db.storage.from('voices').download(data![0].path)
  expect(file!.size).toBeGreaterThan(100)

  // A wrong or missing token opens nothing.
  expect((await request.get(`/api/voice/${orderId}?t=bad`)).status()).toBe(404)
  await page.goto(`/voice/${orderId}?t=bad`)
  await expect(page.getByRole('heading', { name: /doesn't work/ })).toBeVisible()
})
