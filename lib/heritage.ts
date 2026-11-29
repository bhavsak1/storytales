// Heritage edition (S11): bilingual books for families abroad. Shared by the
// ask page, /start, the APIs, the prompt, the reader and the PDF.

export type HeritageLang = 'hi' | 'gu' | 'ta'
export type HeritageMode = 'both' | 'lang' | 'en'

export const LANGS: Record<HeritageLang, { name: string; native: string; voice: string; elders: string[]; sample: string }> = {
  hi: { name: 'Hindi', native: 'हिंदी', voice: 'hi-IN', elders: ['Nani', 'Dadi', 'Nana', 'Dada'], sample: 'मीरा ने नानी को दीया दिखाया।' },
  gu: { name: 'Gujarati', native: 'ગુજરાતી', voice: 'gu-IN', elders: ['Ba', 'Bapuji', 'Nani', 'Dada'], sample: 'મીરાએ બાને દીવો બતાવ્યો.' },
  ta: { name: 'Tamil', native: 'தமிழ்', voice: 'ta-IN', elders: ['Paatti', 'Thaatha', 'Ammamma'], sample: 'மீரா பாட்டிக்கு விளக்கைக் காட்டினாள்.' },
}
export const HERITAGE_LANGS = Object.keys(LANGS) as HeritageLang[]

export interface HeritageAnswers {
  lang: HeritageLang
  /** What the child calls the grandparent: Nani, Ba, Paatti… */
  elder: string
  /** Where the child lives now (New Jersey). */
  home: string
  /** Where the grandparent lives (Ahmedabad). */
  elderHome: string
  /** What they love doing together (making laddoos). */
  together: string
  /** What the story is about (Diwali on a video call). */
  moment: string
  mode: HeritageMode
}

/** One bilingual page. `text` stays the English line, as in every book. */
export interface HeritagePage {
  page: number
  script: string
  translit: string
  text: string
  scene?: unknown
}

export interface GlossaryWord {
  word: string
  translit: string
  english: string
}

export const LINE_MAX = 400

function clip(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

export function isHeritageLang(v: unknown): v is HeritageLang {
  return v === 'hi' || v === 'gu' || v === 'ta'
}

/** Cleans answers from an untrusted source. Null without a known language. */
export function cleanHeritageAnswers(input: unknown): HeritageAnswers | null {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  if (!isHeritageLang(o.lang)) return null
  return {
    lang: o.lang,
    elder: clip(o.elder, 30) || LANGS[o.lang].elders[0],
    home: clip(o.home, 60),
    elderHome: clip(o.elderHome, 60),
    together: clip(o.together, 80),
    moment: clip(o.moment, 100),
    mode: o.mode === 'lang' || o.mode === 'en' ? o.mode : 'both',
  }
}

/** Cleans one edited line (the parent can change any line before keeping it). */
export function cleanLine(v: unknown): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, LINE_MAX) : ''
}

/** Glossary words that appear on a page's family-language line. */
export function wordsOnPage(script: string, glossary: GlossaryWord[]): GlossaryWord[] {
  return glossary.filter((g) => script.includes(g.word))
}

/**
 * For read-along with a recorded voice (no word timings): which word is being
 * read at `ms` into a recording of `durationMs`, spreading time by word length.
 */
export function wordAt(words: string[], ms: number, durationMs: number): number {
  if (!words.length || durationMs <= 0) return -1
  if (ms >= durationMs) return words.length - 1
  const weights = words.map((w) => Math.max(1, [...w].length))
  const total = weights.reduce((a, b) => a + b, 0)
  let acc = 0
  const target = (Math.max(0, ms) / durationMs) * total
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i]
    if (target < acc) return i
  }
  return words.length - 1
}
