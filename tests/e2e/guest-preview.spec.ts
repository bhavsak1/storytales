import { expect, test, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { PARENT, anonKey, resetRateLimits, serviceClient, sessionCookies, signIn, url } from './helpers/auth'

// S7: a guest gets a 2-page preview with no sign-up; consent comes before
// any photo upload; emailed preview links expire after 24 hours.

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)

test.beforeEach(async () => {
  await resetRateLimits()
})

async function fromHome(page: Page, name = 'Meera', age = '5') {
  await page.goto('/')
  await page.getByLabel("Child's name").fill(name)
  await page.getByLabel('Age (2 to 10)').fill(age)
  await page.getByRole('button', { name: /paint the first pages/i }).click()
  await expect(page).toHaveURL(/\/start$/)
  await expect(page.getByRole('heading', { name: `Put ${name} in the pictures` })).toBeVisible()
}

async function guest() {
  const client = createClient(url, anonKey, { auth: { persistSession: false } })
  const { data, error } = await client.auth.signInAnonymously()
  if (error || !data.session) throw new Error('anonymous sign-in failed')
  return { userId: data.user!.id, headers: { authorization: `Bearer ${data.session.access_token}` } }
}

function orderIdFrom(page: Page): string {
  return page.url().split('/preview/')[1].split('?')[0]
}

test('a guest gets a 2-page preview end to end, with no sign-up', async ({ page }) => {
  await fromHome(page)
  await page.getByRole('button', { name: 'Skip, draw Meera from the words' }).click()
  await expect(page).toHaveURL(/\/preview\//)
  await expect(page.getByRole('heading', { name: /Meera's book · page 1 of 6/ })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(/Meera smiled on page 1/)).toBeVisible()
  await expect(page).not.toHaveURL(/login/)

  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.getByRole('heading', { name: /page 2 of 6/ })).toBeVisible()
  const corner = page.locator('[data-component="page-corner"]')
  await expect(corner).toContainText('4 more pages')
  await expect(corner).toContainText('₹')

  // The order belongs to an anonymous guest and is a previewed, unpaid draft.
  const db = serviceClient()
  const { data: order } = await db
    .from('orders')
    .select('user_id, status, payment_status, preview_progress, child_name, theme')
    .eq('id', orderIdFrom(page))
    .single()
  expect(order).toMatchObject({ status: 'previewed', payment_status: 'pending', child_name: 'Meera', theme: 'the floating islands' })
  expect(order!.preview_progress).toMatchObject({ stage: 'ready', done: 2, total: 2 })
  const { data: owner } = await db.auth.admin.getUserById(order!.user_id)
  expect(owner.user?.is_anonymous).toBe(true)
})

test('consent is recorded before any photo upload', async ({ page, request }) => {
  // The API refuses a photo until consent exists.
  const g = await guest()
  const refused = await request.post('/api/validate-photo', {
    headers: g.headers,
    multipart: { photo: { name: 'kid.png', mimeType: 'image/png', buffer: PNG } },
  })
  expect(refused.status()).toBe(403)
  const db = serviceClient()
  const { data: none } = await db.storage.from('child-photos').list(g.userId)
  expect(none ?? []).toHaveLength(0)
  expect((await request.post('/api/consent', { headers: g.headers, data: { agree: false } })).status()).toBe(400)

  // In the browser: no photo picker until the box is ticked.
  await fromHome(page, 'Kabir', '6')
  await page.getByRole('button', { name: 'Choose a photo' }).click()
  await expect(page.getByRole('status')).toHaveText('Please tick the box first.')
  await page.getByRole('checkbox', { name: /parent or guardian/ }).check()
  await page.getByTestId('photo-input').setInputFiles({ name: 'kid.png', mimeType: 'image/png', buffer: PNG })
  // The parent sees their photo beside the storybook version before the story starts.
  await expect(page.getByRole('img', { name: 'Your photo of Kabir' })).toBeVisible()
  await expect(page.getByTestId('avatar-preview')).toBeVisible({ timeout: 30_000 })
  await expect(page).toHaveURL(/\/start/)
  await page.getByRole('radio', { name: /a boy \(he\)/ }).check()
  await page.getByRole('button', { name: 'Make Kabir’s story' }).click()
  await expect(page).toHaveURL(/\/preview\//, { timeout: 30_000 })
  await expect(page.getByRole('heading', { name: /Kabir's book · page 1/ })).toBeVisible({ timeout: 30_000 })

  const { data: order } = await db.from('orders').select('user_id, details').eq('id', orderIdFrom(page)).single()
  const { data: consents } = await db.from('photo_consents').select('consented_at, policy_version').eq('user_id', order!.user_id)
  expect(consents).toHaveLength(1)
  const { data: photos } = await db.storage.from('child-photos').list(order!.user_id)
  expect(photos!.length).toBeGreaterThan(0)
  for (const p of photos!) expect(new Date(p.created_at!).getTime()).toBeGreaterThanOrEqual(new Date(consents![0].consented_at).getTime())
  expect(order!.details.photoPath).toMatch(new RegExp(`^${order!.user_id}/`))
  expect(order!.details.gender).toBe('Boy')
})

test('the painting screen shows the real progress from the server', async ({ page, context }) => {
  const me = await signIn(PARENT)
  const db = serviceClient()
  const { data: order } = await db
    .from('orders')
    .insert({
      user_id: me.userId,
      child_name: 'Anaya',
      child_age: '6-7 years',
      interests: 'mangoes',
      theme: 'the moon',
      amount: 5000,
      book_type: 'storybook',
      status: 'draft',
      payment_status: 'pending',
      details: {},
      preview_progress: { stage: 'painting', done: 1, total: 2, now: 'the golden wings…' },
    })
    .select('id')
    .single()
  await context.addCookies(await sessionCookies(PARENT))
  await page.goto(`/preview/${order!.id}`)
  await expect(page.getByRole('heading', { name: "Painting Anaya's first pages" })).toBeVisible()
  await expect(page.getByText('now: the golden wings…')).toBeVisible()
  await expect(page.getByText('painted 1 of 2 pages')).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '58')

  // When the server finishes, the screen turns into the preview by itself.
  await db
    .from('orders')
    .update({
      status: 'previewed',
      previewed_at: new Date().toISOString(),
      preview: { title: 'Anaya Goes to the Moon', pages: [{ page: 1, text: 'One.' }, { page: 2, text: 'Two.' }], illustrations: [null, null] },
      preview_progress: { stage: 'ready', done: 2, total: 2 },
    })
    .eq('id', order!.id)
  await expect(page.getByRole('heading', { name: /Anaya's book · page 1 of 8/ })).toBeVisible()
})

test('the emailed link opens the preview anywhere for 24 hours, then expires', async ({ page, browser, request }) => {
  await fromHome(page, 'Ishaan', '4')
  await page.getByRole('button', { name: /^Skip/ }).click()
  await expect(page.getByRole('heading', { name: /Ishaan's book · page 1/ })).toBeVisible({ timeout: 30_000 })
  const orderId = orderIdFrom(page)

  // Ask for the link (the guest's own session).
  const res = await page.request.post(`/api/previews/${orderId}/email`, { data: { email: 'guest@example.test' } })
  expect(res.status()).toBe(200)
  const outbox = (await (await request.get('/api/dev/outbox')).json()).emails as { to: string; html: string }[]
  const mail = outbox.reverse().find((m) => m.to === 'guest@example.test')!
  const link = mail.html.match(/href="([^"]+\/preview\/[^"]+)"/)![1].replace(/&amp;/g, '&')
  expect(link).toContain(`/preview/${orderId}?t=`)

  // Another device, no session: the link works; the bare URL doesn't.
  const other = await browser.newContext()
  const p2 = await other.newPage()
  const path = new URL(link).pathname + new URL(link).search
  await p2.goto(path)
  await expect(p2.getByRole('heading', { name: /Ishaan's book · page 1/ })).toBeVisible()
  expect((await p2.request.get(`/api/previews/${orderId}`)).status()).toBe(404)
  const tampered = new URL(link).searchParams.get('t')!.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A'))
  expect((await p2.request.get(`/api/previews/${orderId}?t=${tampered}`)).status()).toBe(404)

  // 25 hours later the preview has expired, link or not.
  await serviceClient()
    .from('orders')
    .update({ previewed_at: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString() })
    .eq('id', orderId)
  expect((await p2.request.get(`/api/previews/${orderId}${new URL(link).search}`)).status()).toBe(410)
  await p2.reload()
  await expect(p2.getByRole('heading', { name: 'This preview has expired' })).toBeVisible()
  await other.close()
})

test('a signed link only opens its own order', async ({ request }) => {
  const g = await guest()
  const db = serviceClient()
  const make = async () =>
    (
      await db
        .from('orders')
        .insert({
          user_id: g.userId, child_name: 'A', child_age: '4-5 years', interests: 'x', theme: 'the moon', amount: 5000,
          book_type: 'storybook', status: 'previewed', previewed_at: new Date().toISOString(), payment_status: 'pending',
          details: {}, preview: { title: 't', pages: [{ page: 1, text: 'a' }], illustrations: [null] },
        })
        .select('id')
        .single()
    ).data!.id as string
  const a = await make()
  const b = await make()
  expect((await request.post(`/api/previews/${a}/email`, { headers: g.headers, data: { email: 'g@example.test' } })).status()).toBe(200)
  const outbox = (await (await request.get('/api/dev/outbox')).json()).emails as { to: string; html: string }[]
  const token = outbox.reverse().find((m) => m.to === 'g@example.test')!.html.match(/\?t=([^"&]+)/)![1]
  expect((await request.get(`/api/previews/${a}?t=${token}`)).status()).toBe(200)
  expect((await request.get(`/api/previews/${b}?t=${token}`)).status()).toBe(404)
  // Someone else can't ask for a link to this order.
  const stranger = await guest()
  expect((await request.post(`/api/previews/${a}/email`, { headers: stranger.headers, data: { email: 'x@example.test' } })).status()).toBe(404)
})

test('free previews are rate limited', async ({ page }) => {
  const g = await guest()
  for (let i = 0; i < 3; i++) {
    const r = await page.request.post('/api/generate-preview', {
      headers: g.headers,
      data: { childName: 'Z', age: '4-5 years', interests: 'trains', theme: 'the moon', background: true },
    })
    expect(r.status()).toBe(200)
  }
  await fromHome(page, 'Zoya', '5')
  await page.getByRole('button', { name: /^Skip/ }).click()
  await expect(page.getByRole('status')).toHaveText(/all the free previews for today/)
})
