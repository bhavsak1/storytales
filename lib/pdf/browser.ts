// Headless Chromium for HTML-to-PDF (S11). jsPDF can't shape Indic scripts;
// Chromium (HarfBuzz) does. On Vercel it uses @sparticuz/chromium; locally
// CHROMIUM_PATH (or Puppeteer's own Chrome).
import type { Browser } from 'puppeteer'

async function launch(): Promise<Browser> {
  const puppeteer = (await import('puppeteer')).default
  if (process.env.VERCEL) {
    const chromium = (await import('@sparticuz/chromium')).default
    return puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true })
  }
  return puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  })
}

export type PdfFormat = 'a4' | 'letter'

/** Renders self-contained HTML (fonts inlined) to a PDF. */
export async function htmlToPdf(html: string, format: PdfFormat = 'a4'): Promise<Buffer> {
  const browser = await launch()
  try {
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    const pdf = await page.pdf({ format: format === 'letter' ? 'letter' : 'a4', printBackground: true, preferCSSPageSize: false })
    return Buffer.from(pdf)
  } finally {
    await browser.close()
  }
}
