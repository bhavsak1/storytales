import { expect, test, type Page } from '@playwright/test'
import { PARENT, resetRateLimits, serviceClient, sessionCookies, signIn } from './helpers/auth'
import { latestCode } from './helpers/mail'

// S8: from the home page to reading the finished book, on phone and desktop.

test.beforeEach(async () => {
  await resetRateLimits()
})

async function previewAsGuest(page: Page, name: string, age = '5') {
  await page.goto('/')
  await page.getByLabel("Child's name").fill(name)
  await page.getByLabel('Age (2 to 10)').fill(age)
  await page.getByRole('button', { name: /paint the first pages/i }).click()
  await page.getByRole('button', { name: new RegExp(`^Skip, draw ${name}`) }).click()
  await expect(page.getByRole('heading', { name: new RegExp(`${name}'s book · page 1`) })).toBeVisible({ timeout: 30_000 })
  return page.url().split('/preview/')[1].split('?')[0]
}

async function turnThePage(page: Page) {
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await page.locator('[data-component="page-corner"]').click()
  await expect(page.getByText('This book belongs to')).toBeVisible()
}

async function signInWithCode(page: Page, email: string) {
  const sentAt = Date.now()
  await page.getByLabel('Your email').fill(email)
  await page.getByRole('button', { name: 'Send code' }).click()
  await expect(page.getByText(/We sent a 6-digit code/)).toBeVisible()
  await page.getByLabel('6-digit code').fill(await latestCode(email, sentAt))
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText(`We'll keep it for ${email}`)).toBeVisible()
}

test('home to reading the finished book', async ({ page }, info) => {
  const email = `journey-${info.project.name}-${Date.now()}@example.test`
  const orderId = await previewAsGuest(page, 'Meera')
  await turnThePage(page)
  await expect(page.getByText('Meera', { exact: true })).toBeVisible()

  // Paying needs an account first.
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await expect(page.getByRole('status')).toHaveText(/choose where to keep the book/)

  await signInWithCode(page, email)
  await page.getByRole('checkbox', { name: /It's a gift/ }).check()
  await page.getByRole('button', { name: /^Pay ₹/ }).click()

  // The making screen, then the reader.
  await expect(page).toHaveURL(new RegExp(`/books/${orderId}/making`))
  await expect(page.getByRole('heading', { name: /Meera's book/ })).toBeVisible()
  await page.getByLabel(/A note on the first page/).fill('For Meera, love Nani')
  await page.getByRole('button', { name: 'Save note' }).click()
  await expect(page.getByText('Saved. It goes on the first page.')).toBeVisible()
  await page.getByRole('link', { name: 'Open the book' }).click({ timeout: 30_000 })

  await expect(page).toHaveURL(new RegExp(`/read/${orderId}`))
  await expect(page.getByText('For Meera, love Nani')).toBeVisible()
  await expect(page.getByText(/page 1 of \d+/)).toBeVisible()
  await page.getByRole('button', { name: 'Next page' }).last().click()
  await expect(page.getByText(/page 2 of \d+/)).toBeVisible()
  const pdf = page.getByRole('link', { name: 'PDF' })
  await expect(pdf).toHaveAttribute('href', /\/api\/books\/.+\/pdf/)

  // The preview moved from the guest to the new account; it's paid, a gift.
  const db = serviceClient()
  const { data: order } = await db.from('orders').select('user_id, status, payment_status, gift, details').eq('id', orderId).single()
  const { data: owner } = await db.auth.admin.getUserById(order!.user_id)
  expect(owner.user?.email).toBe(email)
  expect(owner.user?.is_anonymous).toBeFalsy()
  expect(order).toMatchObject({ status: 'ready', payment_status: 'paid', gift: true })
  expect(order!.details.dedication).toBe('For Meera, love Nani')

  // My books shows it as ready.
  await page.goto('/books')
  await expect(page.getByRole('heading', { name: 'Your shelf' })).toBeVisible()
  await expect(page.getByText('Ready · read or download')).toBeVisible()
})

test('a family link opens the book without signing in, and nothing else', async ({ page, browser, context }) => {
  await context.addCookies(await sessionCookies(PARENT))
  const me = await signIn(PARENT)
  const orderId = await previewAsGuest(page, 'Kabir') // signed in already, so no guest
  await turnThePage(page)
  await page.getByRole('button', { name: /^Pay ₹/ }).click()
  await page.getByRole('link', { name: 'Open the book' }).waitFor({ timeout: 30_000 })

  const res = await page.request.post(`/api/orders/${orderId}/family-link`, { headers: me.headers })
  const { url } = await res.json()
  const family = await browser.newContext()
  const fp = await family.newPage()
  const u = new URL(url)
  await fp.goto(u.pathname + u.search)
  await expect(fp.getByText(/page 1 of/)).toBeVisible()
  await expect(fp.getByRole('link', { name: 'PDF' })).toHaveCount(0)
  expect((await fp.request.get(`/api/read/${orderId}`)).status()).toBe(404)
  expect((await fp.request.get(`/api/previews/${orderId}${u.search}`)).status()).toBe(404)
  await family.close()
})

test('a referral code takes the same amount off for both sides', async ({ page, browser }) => {
  const db = serviceClient()
  const { data: price } = await db.from('prices').select('amount_minor').eq('product', 'storybook_digital').eq('currency', 'INR').single()
  const { data: ref } = await db.from('prices').select('amount_minor').eq('product', 'referral_discount').single()
  const full = price!.amount_minor
  const off = ref!.amount_minor
  const rupees = (m: number) => `₹${m / 100}`

  // The referrer finds their code on My books.
  const a = await browser.newContext()
  await a.addCookies(await sessionCookies(PARENT))
  const ap = await a.newPage()
  await ap.goto('/books')
  const code = (await ap.getByTestId('referral-code').innerText()).trim()
  expect(code).toMatch(/^[A-Z]+-[A-Z2-9]{4}$/)

  // A friend, as a new guest, uses it on their first book.
  const email = `friend-${Date.now()}@example.test`
  const orderId = await previewAsGuest(page, 'Anaya', '6')
  await turnThePage(page)
  await signInWithCode(page, email)
  await page.getByLabel("Friend's code").fill(code)
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.getByTestId('total')).toHaveText(rupees(full - off))
  await page.getByRole('button', { name: `Pay ${rupees(full - off)} & turn the page` }).click()
  await expect(page).toHaveURL(/\/making/)
  const { data: paid } = await db.from('orders').select('amount, discount_minor, referral_code').eq('id', orderId).single()
  expect(paid).toMatchObject({ amount: full - off, discount_minor: off, referral_code: code })

  // The referrer now has the same amount off their next book.
  await ap.reload()
  await expect(ap.getByText(`You have ${rupees(off)} off your next book.`)).toBeVisible()
  const me = await signIn(PARENT)
  const { data: next } = await db
    .from('orders')
    .insert({ user_id: me.userId, child_name: 'Ira', child_age: '4-5 years', interests: 'x', theme: 'the moon', amount: full, book_type: 'storybook', status: 'previewed', previewed_at: new Date().toISOString(), payment_status: 'pending', details: {}, preview: { title: 't', pages: [{ page: 1, text: 'a' }], illustrations: [null] } })
    .select('id')
    .single()
  const quote = await (await ap.request.get(`/api/orders/${next!.id}/quote`, { headers: me.headers })).json()
  expect(quote).toMatchObject({ credit: off, total: full - off })

  // Codes are for a first book: the friend can't use one again, and nobody can use their own.
  const again = await (await page.request.get(`/api/orders/${next!.id}/quote?code=${code}`)).json().catch(() => null)
  expect(again?.codeDiscount ?? 0).toBe(0)
  const own = await (await ap.request.get(`/api/orders/${next!.id}/quote?code=${code}`, { headers: me.headers })).json()
  expect(own.codeDiscount).toBe(0)
  await a.close()
})

test('guests cannot pay, and cannot claim someone else’s preview', async ({ page, request }) => {
  const orderId = await previewAsGuest(page, 'Zoya')
  const r = await page.request.post('/api/create-order', { data: { orderId, childName: 'Zoya' } })
  expect(r.status()).toBe(401)
  const me = await signIn(PARENT)
  const other = await request.post(`/api/orders/${orderId}/claim`, { headers: me.headers, data: { guestToken: 'not-a-token' } })
  expect(other.status()).toBe(401)
})
