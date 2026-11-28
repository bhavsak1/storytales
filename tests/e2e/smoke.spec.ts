import { expect, test } from '@playwright/test'

test('home page loads with a way to start', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/StoryGennie/i)
  await expect(page.getByRole('link', { name: /create|story|start/i }).first()).toBeVisible()
})

test('create sends signed-out visitors to login', async ({ page }) => {
  await page.goto('/create')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByPlaceholder('you@example.com')).toBeVisible()
})

test('mock mode is on (never real AI in tests)', async ({ request }) => {
  const res = await request.get('/api/dev/outbox')
  expect(res.status()).toBe(200)
})
