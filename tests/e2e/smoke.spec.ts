import { expect, test } from '@playwright/test'

test('home page loads with a way to start', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/StoryGennie/i)
  await expect(page.getByRole('button', { name: /paint the first pages/i })).toBeVisible()
})

test('the old /create page permanently redirects to /start', async ({ page, request }) => {
  const res = await request.get('/create', { maxRedirects: 0 })
  expect(res.status()).toBe(308)
  expect(res.headers()['location']).toMatch(/\/start$/)
  await page.goto('/create')
  await expect(page).toHaveURL(/\/start$/)
})

test('mock mode is on (never real AI in tests)', async ({ request }) => {
  const res = await request.get('/api/dev/outbox')
  expect(res.status()).toBe(200)
})
