// Helper books (S9): the family's answers and the public side of a topic.
// Shared by the topic pages, /start, the preview API and the prompt builder,
// so they agree on what an answer is. Prompt templates are server-only.

export const HELPER_KEYS = ['word', 'comfort', 'worry', 'routine'] as const
export type HelperKey = (typeof HELPER_KEYS)[number]

export interface HelperQuestion {
  key: HelperKey
  /** The words before the blank, e.g. "At home we say". */
  lead: string
  placeholder?: string
  /** Tap-to-fill answers ("the loud flush"). */
  chips?: string[]
}

export interface HelperChart {
  /** "{child}'s Brave Potty Chart" */
  title: string
  subtitle: string
  /** Rows of the week grid, e.g. ["Morning", "Night"]. Empty means one row. */
  rows: string[]
}

export interface HelperExtras {
  chart: HelperChart
  /** Tips for the "For grown-ups" page. General guidance only. */
  grown_ups: string[]
}

/** A topic as public pages see it (no prompt template). */
export interface PublicTopic {
  slug: string
  title: string
  age_min: number
  age_max: number
  tagline: string
  ask_phrase: string
  summary: string
  questions: HelperQuestion[]
  extras: HelperExtras
  sort: number
}

export type HelperAnswers = { topic: string } & Record<HelperKey, string>

export const HELPER_PAGES = 6
export const ANSWER_MAX = 60

function clip(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** Cleans answers from an untrusted source (browser storage or a request body). */
export function cleanHelperAnswers(input: unknown): HelperAnswers | null {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const topic = clip(o.topic, 60)
  if (!/^[a-z0-9-]{2,60}$/.test(topic)) return null
  return {
    topic,
    word: clip(o.word, ANSWER_MAX),
    comfort: clip(o.comfort, ANSWER_MAX),
    worry: clip(o.worry, ANSWER_MAX),
    routine: clip(o.routine, ANSWER_MAX * 2),
  }
}

/** Puts the child's name into chart titles and grown-up tips. */
export function withChild(text: string, child: string): string {
  return text.replace(/\{child\}/g, child || 'Your child')
}

/** The family's own words that the finished text should contain. */
export function familyWords(a: Pick<HelperAnswers, 'word' | 'comfort'>): string[] {
  return [a.word, a.comfort].map((w) => w.trim()).filter((w) => w.length > 1)
}

/** Which of the family's words the story text never uses. */
export function missingFamilyWords(pages: { text: string }[], a: Pick<HelperAnswers, 'word' | 'comfort'>): string[] {
  const text = pages.map((p) => p.text).join(' ').toLowerCase()
  return familyWords(a).filter((w) => !text.includes(w.toLowerCase()))
}

export const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
