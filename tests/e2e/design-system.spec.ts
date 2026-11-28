import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// S5: the v2 shell, components and back pages are accessible (WCAG 2 AA).

const PAGES = ['/', '/components', '/questions', '/privacy', '/refunds', '/terms', '/contact', '/helpers', '/helpers/potty-training', '/post', '/post/new/diwali', '/heritage', '/heritage/start']

for (const path of PAGES) {
  test(`${path} has no WCAG AA violations`, async ({ page }) => {
    await page.goto(path)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      // axe ignores clip-path, so it can't see the corner's own vermilion
      // triangle behind its text. That pair (5.3:1) is checked in
      // tests/unit/contrast.test.ts instead.
      .exclude('[data-component="page-corner"]')
      .analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  })
}

test('the footer links every back page', async ({ page }) => {
  await page.goto('/questions')
  const footer = page.getByRole('contentinfo')
  for (const name of ['Questions', 'Privacy', 'Terms', 'Refunds', 'Contact']) {
    const link = footer.getByRole('link', { name })
    await expect(link).toBeVisible()
    const href = await link.getAttribute('href')
    expect((await page.request.get(href!)).status(), name).toBe(200)
  }
})

test('keyboard: skip link, then the header, then the word picker', async ({ page }) => {
  await page.goto('/components')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'StoryGennie home' })).toBeFocused()

  const picker = page.getByRole('group', { name: 'What they love' })
  const rockets = picker.getByRole('button', { name: 'rockets' })
  await rockets.focus()
  await page.keyboard.press('Enter')
  await expect(rockets).toHaveAttribute('aria-pressed', 'true')
  await expect(picker.getByRole('button', { name: 'elephants' })).toHaveAttribute('aria-pressed', 'false')
})

test('the language toggle remembers the choice', async ({ page }) => {
  await page.goto('/components')
  const toggle = page.getByRole('button', { name: /story language/ })
  await expect(toggle).toHaveAccessibleName(/story language: English/)
  await toggle.click()
  await expect(toggle).toHaveAccessibleName(/story language: Hindi/)
  await page.reload()
  await expect(page.getByRole('button', { name: /story language: Hindi/ })).toBeVisible()
})

test('pages carry a real description and a share image', async ({ page, request }) => {
  await page.goto('/questions')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{40,}/)
  const og = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(og).toBeTruthy()
  const img = await request.get(new URL(og!).pathname)
  expect(img.status()).toBe(200)
  expect(img.headers()['content-type']).toContain('image/png')
})

test('no Google Fonts requests from the v2 shell', async ({ page }) => {
  const fontHosts: string[] = []
  page.on('request', (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) fontHosts.push(r.url())
  })
  await page.goto('/components')
  await page.waitForLoadState('networkidle')
  expect(fontHosts).toEqual([])
})
