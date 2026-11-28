// Heritage edition PDF (S11): HTML with Noto fonts, printed by Chromium so
// conjuncts and vowel signs in Devanagari, Gujarati and Tamil shape correctly.
import { readFileSync } from 'fs'
import path from 'path'
import { LANGS, wordsOnPage, type GlossaryWord, type HeritageLang, type HeritageMode, type HeritagePage } from '@/lib/heritage'
import { fetchImageAsBase64 } from './images'
import { htmlToPdf, type PdfFormat } from './browser'

const FONT_FILES: Record<string, string> = {
  'Noto Sans Devanagari': '@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2',
  'Noto Sans Gujarati': '@fontsource/noto-sans-gujarati/files/noto-sans-gujarati-gujarati-400-normal.woff2',
  'Noto Sans Tamil': '@fontsource/noto-sans-tamil/files/noto-sans-tamil-tamil-400-normal.woff2',
  'Young Serif': '@fontsource/young-serif/files/young-serif-latin-400-normal.woff2',
  'Atkinson Hyperlegible': '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2',
}

export const SCRIPT_FONT: Record<HeritageLang, string> = {
  hi: 'Noto Sans Devanagari',
  gu: 'Noto Sans Gujarati',
  ta: 'Noto Sans Tamil',
}

let fontCss: string | null = null
/** @font-face rules with the fonts inlined, so the page needs no network. */
export function fontFaces(): string {
  if (fontCss) return fontCss
  fontCss = Object.entries(FONT_FILES)
    .map(([family, file]) => {
      const data = readFileSync(path.join(process.cwd(), 'node_modules', file)).toString('base64')
      return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data}) format('woff2');font-display:block}`
    })
    .join('\n')
  return fontCss
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export interface HeritagePdfInput {
  title: string
  childName: string
  dedication: string
  lang: HeritageLang
  mode: HeritageMode
  pages: HeritagePage[]
  illustrations: (string | null)[]
  glossary: GlossaryWord[]
}

/** The book as one HTML document, one printed page per story page. */
export function heritageHtml(input: HeritagePdfInput, images: (string | null)[] = []): string {
  const font = SCRIPT_FONT[input.lang]
  const lang = LANGS[input.lang]
  const pages = input.pages
    .map((p, i) => {
      const img = images[i]
      const words = wordsOnPage(p.script, input.glossary)
      return `<section class="page">
  ${img ? `<img class="art" src="${img}" alt="">` : '<div class="art blank"></div>'}
  <div class="words">
    ${input.mode !== 'en' ? `<p class="script" lang="${input.lang}">${esc(p.script)}</p>` : ''}
    ${input.mode === 'both' ? `<p class="translit">${esc(p.translit)}</p>` : ''}
    ${input.mode !== 'lang' ? `<p class="english" lang="en">${esc(p.text)}</p>` : ''}
    ${words.length && input.mode !== 'en' ? `<p class="gloss">${words.map((w) => `<span lang="${input.lang}">${esc(w.word)}</span> · ${esc(w.translit)} · ${esc(w.english)}`).join(' &nbsp; ')}</p>` : ''}
  </div>
  <span class="num">${p.page}</span>
</section>`
    })
    .join('\n')

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(input.title)}</title>
<style>
${fontFaces()}
@page{margin:0}
*{box-sizing:border-box}
body{margin:0;color:#1E2A5A;font-family:'Atkinson Hyperlegible',sans-serif;background:#F4ECDF}
.page{width:100vw;height:100vh;page-break-after:always;display:flex;flex-direction:column;padding:14mm;position:relative;overflow:hidden}
.cover{justify-content:center;align-items:center;text-align:center;gap:6mm}
.cover h1{font-family:'Young Serif',serif;font-size:34pt;margin:0}
.cover .lang{font-family:'${font}';font-size:22pt;margin:0}
.art{width:100%;height:52%;object-fit:cover;border-radius:3mm}
.art.blank{background:#2E6B4F}
.words{flex:1;display:flex;flex-direction:column;justify-content:center;gap:3mm;padding-top:6mm}
.script{font-family:'${font}',sans-serif;font-size:24pt;line-height:1.6;margin:0}
.translit{font-family:'Atkinson Hyperlegible',sans-serif;font-style:italic;font-size:13pt;color:#5C5040;margin:0}
.english{font-family:'Young Serif',serif;font-size:16pt;line-height:1.5;margin:0}
.gloss{font-size:10pt;color:#5C5040;border-top:1px dashed #C9B48A;padding-top:3mm;margin:0}
.gloss span{font-family:'${font}',sans-serif;font-size:12pt}
.num{position:absolute;right:14mm;bottom:9mm;font-size:10pt;color:#5C5040}
.note{font-family:'Young Serif',serif;font-size:18pt;font-style:italic}
</style></head><body>
<section class="page cover">
  <h1>${esc(input.title)}</h1>
  <p class="lang" lang="${input.lang}">${esc(lang.native)} + English</p>
  <p>A story for ${esc(input.childName)} · StoryGennie Heritage</p>
</section>
${input.dedication ? `<section class="page cover"><p class="note">${esc(input.dedication)}</p></section>` : ''}
${pages}
<section class="page cover"><h1>The End</h1><p class="lang" lang="${input.lang}">${esc(lang.sample)}</p><p>storygennie.com</p></section>
</body></html>`
}

/** Builds the Heritage PDF. Pictures are inlined so nothing loads remotely. */
export async function renderHeritagePdf(input: HeritagePdfInput, format: PdfFormat = 'a4'): Promise<Buffer> {
  const images = await Promise.all(
    input.illustrations.map(async (url) => {
      if (!url) return null
      return (await fetchImageAsBase64(url)) || null
    })
  )
  return htmlToPdf(heritageHtml(input, images), format)
}
