import { expect, test, type Page } from '@playwright/test'
import { PARENT, resetRateLimits, serviceClient, sessionCookies } from './helpers/auth'
import { deleteOldDrafts } from '../../lib/server/drafts'

test.beforeEach(async () => {
  await resetRateLimits()
})

async function fillSentence(page: Page, name = 'Meera', age = '5') {
  await page.getByLabel("Child's name").fill(name)
  await page.getByLabel('Age (2 to 10)').fill(age)
}

test('the cover updates as the sentence is filled in, with no sign-in', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /paint the first pages/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /log ?in|sign ?in/i })).toHaveCount(0)

  await fillSentence(page)
  const cover = page.getByRole('figure', { name: /Book cover/ })
  await expect(cover).toContainText('Meera and the Floating Islands')
  await expect(cover).toContainText('a storybook for Meera')

  // Change where they go: the title follows.
  await page.getByRole('button', { name: /the floating islands/ }).click()
  await page.getByRole('group', { name: 'Where they go' }).getByRole('button', { name: 'the moon' }).click()
  await expect(cover).toContainText('Meera Goes to the Moon')

  // Change what they love.
  await page.getByRole('button', { name: /^elephants \(change/ }).click()
  await page.getByRole('group', { name: 'What they love' }).getByRole('button', { name: 'rockets' }).click()
  await expect(page.getByRole('button', { name: /^rockets \(change/ })).toBeVisible()

  // The shelf keeps a space for the child.
  await expect(page.getByText('this space is for')).toBeVisible()
  await expect(page.locator('#shelf-heading')).toBeVisible()
})

test('the draft is kept in the browser and saved on the server', async ({ page }) => {
  await page.goto('/')
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/drafts') && r.status() === 200)
  await fillSentence(page, 'Kabir', '7')
  await saved

  // Debounced: wait until the last keystroke has been saved too.
  await expect
    .poll(async () => {
      const id = await page.evaluate(() => localStorage.getItem('sg-draft-id'))
      if (!id) return null
      const { data } = await serviceClient().from('drafts').select('data').eq('id', id).maybeSingle()
      return data?.data
    })
    .toMatchObject({ name: 'Kabir', age: '7', loves: 'elephants', place: 'the floating islands' })

  // A reload brings the sentence back.
  await page.reload()
  await expect(page.getByLabel("Child's name")).toHaveValue('Kabir')
  await expect(page.getByLabel('Age (2 to 10)')).toHaveValue('7')

  // The API serves it back to the browser that holds the id.
  const id = await page.evaluate(() => localStorage.getItem('sg-draft-id'))
  const res = await page.request.get(`/api/drafts/${id}`)
  expect((await res.json()).draft.name).toBe('Kabir')
})

test('the drafts API cleans what it is sent and ignores unknown ids', async ({ request }) => {
  const res = await request.post('/api/drafts', {
    data: {
      id: '00000000-0000-0000-0000-000000000000',
      draft: { name: '<b>Asha</b>  ', age: '99x', loves: 'kites', place: 'not a place', lang: 'xx', userId: 'nope' },
    },
  })
  expect(res.status()).toBe(200)
  const { id } = await res.json()
  expect(id).not.toBe('00000000-0000-0000-0000-000000000000')
  const { data } = await serviceClient().from('drafts').select('data, user_id').eq('id', id).single()
  expect(data!.data).toEqual({ name: 'bAsha/b', age: '99', loves: 'kites', place: 'the floating islands', lang: 'en', helper: null, post: null, heritage: null })
  expect(data!.user_id).toBeNull()

  expect((await request.get('/api/drafts/not-a-uuid')).status()).toBe(404)
})

test('starting without a name or a sensible age asks for it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /paint the first pages/i }).click()
  await expect(page.getByRole('status')).toHaveText('Add their name first.')
  await expect(page.getByLabel("Child's name")).toBeFocused()

  await page.getByLabel("Child's name").fill('Meera')
  await page.getByLabel('Age (2 to 10)').fill('14')
  await page.getByRole('button', { name: /paint the first pages/i }).click()
  await expect(page.getByRole('status')).toHaveText('Add an age from 2 to 10.')
  await expect(page).toHaveURL(/\/$/)
})

test('a filled sentence carries into the preview flow', async ({ page }) => {
  await page.goto('/')
  await fillSentence(page, 'Anaya', '6')
  await page.getByRole('button', { name: /the floating islands/ }).click()
  await page.getByRole('button', { name: 'the snowy Himalayas' }).click()
  await page.getByRole('button', { name: /paint the first pages/i }).click()

  await expect(page).toHaveURL(/\/start$/)
  await expect(page.getByRole('heading', { name: 'Put Anaya in the pictures' })).toBeVisible()
  await expect(page.getByText('Once upon a time, Anaya, age 6, who loved elephants…')).toBeAttached()
})

test('the old create page picks up the sentence too', async ({ page, context }) => {
  await context.addCookies(await sessionCookies(PARENT))
  await page.goto('/')
  await fillSentence(page, 'Anaya', '6')
  await page.goto('/create')
  await expect(page.locator('input[value="Anaya"]')).toBeVisible()
  await expect(page.locator('select').first()).toHaveValue('6-7 years')
})

test('the home page shows no invented numbers or social proof', async ({ page }) => {
  await page.goto('/')
  const text = await page.locator('body').innerText()
  expect(text).not.toMatch(/\d[\d,.]*\s*\+?\s*(happy\s+)?(families|parents|books made|reviews|customers|downloads)/i)
  expect(text).not.toMatch(/★|rated|testimonial/i)
  // The price shown is the one in the prices table.
  const { data } = await serviceClient().from('prices').select('amount_minor').eq('product', 'storybook_digital').eq('currency', 'INR').single()
  expect(text).toContain(`₹${data!.amount_minor / 100}`)
})

test('drafts untouched for 30 days are deleted by the cleanup job', async () => {
  const db = serviceClient()
  const old = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString()
  const { data: stale } = await db.from('drafts').insert({ data: { name: 'Old' }, updated_at: old }).select('id').single()
  const { data: fresh } = await db.from('drafts').insert({ data: { name: 'New' } }).select('id').single()
  expect(await deleteOldDrafts()).toBeGreaterThanOrEqual(1)
  expect((await db.from('drafts').select('id').eq('id', stale!.id)).data).toHaveLength(0)
  expect((await db.from('drafts').select('id').eq('id', fresh!.id)).data).toHaveLength(1)
})
