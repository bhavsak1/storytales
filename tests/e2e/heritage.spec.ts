import { expect, test } from '@playwright/test'
import { PARENT, OTHER, resetRateLimits, serviceClient, signIn } from './helpers/auth'
import { readyHeritageBook, silentWav } from './helpers/heritage'
import { heritageHtml } from '../../lib/pdf/heritage'

// S11 Heritage edition: conjuncts shape correctly in all 3 scripts (in the
// same Chromium that prints the PDF), the PDF embeds the Noto fonts, lines
// can be edited before keeping the book, and read-along stays in sync.

test.beforeEach(async () => resetRateLimits())

const CLUSTERS = {
  hi: { font: 'Noto Sans Devanagari', clusters: ['क्ष', 'स्व', 'ड्ड', 'त्र', 'श्र'] },
  gu: { font: 'Noto Sans Gujarati', clusters: ['સ્વ', 'ષ્ટ', 'ત્ર', 'ક્ષ', 'શ્ર'] },
  ta: { font: 'Noto Sans Tamil', clusters: ['க்க', 'ட்டு', 'ஸ்ரீ', 'க்ஷ', 'ப்பா'] },
} as const

for (const [lang, { font, clusters }] of Object.entries(CLUSTERS)) {
  test(`conjuncts shape correctly in ${font}`, async ({ page }) => {
    const html = heritageHtml({
      title: 'Test',
      childName: 'Meera',
      dedication: '',
      lang: lang as 'hi' | 'gu' | 'ta',
      mode: 'both',
      pages: [{ page: 1, script: clusters.join(' '), translit: 'x', text: 'x' }],
      illustrations: [null],
      glossary: [],
    })
    await page.setContent(html)
    await page.evaluate(() => document.fonts.ready)
    const result = await page.evaluate(
      ({ font, clusters }) => {
        const width = (s: string) => {
          const el = document.createElement('span')
          el.style.font = `40px '${font}'`
          el.style.whiteSpace = 'pre'
          el.textContent = s
          document.body.appendChild(el)
          const w = el.getBoundingClientRect().width
          el.remove()
          return w
        }
        return {
          loaded: document.fonts.check(`40px '${font}'`, clusters[0]),
          // Shaped cluster vs. its code points drawn one by one (unshaped:
          // visible virama/pulli and dotted circles make it much wider).
          ratios: clusters.map((c) => width(c) / [...c].reduce((s, ch) => s + width(ch), 0)),
        }
      },
      { font, clusters: [...clusters] }
    )
    expect(result.loaded).toBe(true)
    for (const [k, r] of result.ratios.entries()) expect(r, clusters[k]).toBeLessThan(0.85)
  })
}

test('a Heritage book: edit a line in the preview, pay, and the PDF embeds the Noto font', async ({ request }) => {
  const { headers } = await signIn(PARENT)
  const { preview, pay } = await readyHeritageBook(request, headers, 'gu')
  expect(preview.pages[0].script).toMatch(/[઀-૿]/)

  const edit = await request.patch(`/api/orders/${preview.orderId}/lines`, {
    headers,
    data: { page: 1, script: 'મીરાએ બાને દીવો બતાવ્યો.', translit: 'Meeraae Baane divo batavyo.', text: 'Meera showed Ba the lamp.' },
  })
  expect(edit.status(), await edit.text()).toBe(200)
  const other = await signIn(OTHER)
  expect((await request.patch(`/api/orders/${preview.orderId}/lines`, { headers: other.headers, data: { page: 1, text: 'x' } })).status()).toBe(404)

  const orderId = await pay()
  const db = serviceClient()
  const { data: story } = await db.from('stories').select('pages_json, pdf_url').eq('order_id', orderId).single()
  const pages = story!.pages_json as { script: string; translit: string; text: string }[]
  expect(pages[0]).toMatchObject({ script: 'મીરાએ બાને દીવો બતાવ્યો.', text: 'Meera showed Ba the lamp.' })
  expect(pages.every((p) => p.script && p.translit && p.text)).toBe(true)

  const pdf = await request.get(story!.pdf_url!, { headers })
  expect(pdf.status()).toBe(200)
  const bytes = (await pdf.body()).toString('latin1')
  expect(bytes.startsWith('%PDF')).toBe(true)
  expect(bytes).toContain('NotoSansGujarati')

  const read = await (await request.get(`/api/read/${orderId}`, { headers })).json()
  expect(read.heritage).toMatchObject({ lang: 'gu', mode: 'both', elder: 'Ba' })
  expect(read.heritage.glossary.length).toBeGreaterThan(5)
})

test('read-along: the word lights up as it is read, in the family language at 0.75×', async ({ page, request, context }) => {
  const { headers } = await signIn(PARENT)
  const { pay, preview } = await readyHeritageBook(request, headers, 'hi')
  const orderId = await pay()

  // A stand-in speech engine that reports each word as it "speaks" it.
  await page.addInitScript(() => {
    const spoken: { lang: string; rate: number; text: string }[] = []
    ;(window as unknown as { __spoken: typeof spoken }).__spoken = spoken
    class U {
      text: string
      lang = ''
      rate = 1
      onboundary: ((e: { name: string; charIndex: number }) => void) | null = null
      onend: (() => void) | null = null
      constructor(t: string) {
        this.text = t
      }
    }
    let current: U | null = null
    const synth = {
      speak(u: U) {
        current = u
        spoken.push({ lang: u.lang, rate: u.rate, text: u.text })
        const starts = [...u.text.matchAll(/\S+/g)].map((m) => m.index!)
        starts.forEach((c, k) => setTimeout(() => current === u && u.onboundary?.({ name: "word", charIndex: c }), 1500 * k + 100))
      },
      cancel() {
        current = null
      },
      getVoices: () => [],
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synth })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U })
  })

  const cookies = await import('./helpers/auth').then((m) => m.sessionCookies(PARENT))
  await context.addCookies(cookies)
  await page.goto(`/read/${orderId}`)
  const script = page.locator('[data-line="script"]')
  await expect(script).toHaveAttribute('lang', 'hi')
  await page.getByRole('button', { name: '0.75×' }).click()
  await page.getByRole('button', { name: /Read it to Meera/ }).click()

  const spoken = await page.evaluate(() => (window as unknown as { __spoken: { lang: string; rate: number; text: string }[] }).__spoken)
  expect(spoken[0].lang).toBe('hi-IN')
  expect(spoken[0].rate).toBeCloseTo(0.675)
  const words = spoken[0].text.split(/\s+/)
  // Each boundary event lights up exactly that word of the Hindi line.
  for (const k of [0, 1, 2]) {
    await expect(script.locator('[data-reading="true"]')).toHaveText(words[k])
  }
  expect(preview.orderId).toBe(orderId)
})

test('a recorded voice plays with the words lighting up in step', async ({ page, request, context }) => {
  const { headers } = await signIn(PARENT)
  const { pay } = await readyHeritageBook(request, headers, 'hi')
  const orderId = await pay()
  const { url } = await (await request.post(`/api/orders/${orderId}/voice-link`, { headers })).json()
  const t = new URL(url).searchParams.get('t')!
  const up = await request.post(`/api/voice/${orderId}?t=${encodeURIComponent(t)}&page=1&ms=3000`, {
    headers: { 'content-type': 'audio/wav' },
    data: silentWav(3000),
  })
  expect(up.status(), await up.text()).toBe(200)

  await context.addCookies(await import('./helpers/auth').then((m) => m.sessionCookies(PARENT)))
  await page.goto(`/read/${orderId}`)
  await page.getByRole('button', { name: /Read in Nani's voice/ }).click()
  const lit = page.locator('[data-line="script"] [data-reading="true"]')
  await expect(lit).toHaveCount(1)
  const first = await lit.textContent()
  // Later in the recording, a later word is lit.
  await expect.poll(async () => await lit.textContent(), { timeout: 5000 }).not.toBe(first)
})

test('a parent picks Hindi, fills in two homes and edits a line in the free preview', async ({ page }) => {
  await page.goto('/heritage')
  await page.getByRole('link', { name: /Hindi/ }).click()
  await expect(page).toHaveURL(/\/heritage\/start\?lang=hi/)
  await page.getByLabel("Child's name").fill('Meera')
  await page.getByLabel('Age (2 to 10)').fill('5')
  await page.getByLabel('Where they live').fill('New Jersey')
  await page.getByLabel('Where the grandparent lives').fill('Ahmedabad')
  await page.getByRole('button', { name: 'Dadi' }).click()
  await page.getByRole('button', { name: /paint the first pages/i }).click()
  await page.getByRole('button', { name: /^Skip, draw Meera/ }).click()
  await expect(page.getByRole('heading', { name: /Meera's book · page 1/ })).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('[data-line="script"]')).toHaveAttribute('lang', 'hi')
  await expect(page.locator('[data-line="translit"]')).toBeVisible()

  await page.getByRole('button', { name: "Edit this page's words" }).click()
  await page.getByLabel('Family language line').fill('मीरा ने दादी को दीया दिखाया।')
  await page.getByRole('button', { name: 'Save words' }).click()
  await expect(page.locator('[data-line="script"]')).toHaveText('मीरा ने दादी को दीया दिखाया।')
})
