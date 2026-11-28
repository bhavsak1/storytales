// The home page sentence ("Once upon a time, Meera, age 5, who loved
// elephants, flew off to the floating islands.") as data. A Helper book (S9)
// keeps the family's answers in `helper`; a plain storybook leaves it null. Shared by the home
// form, /api/drafts and the create page, so they all agree on what a draft is.

import { cleanHelperAnswers, type HelperAnswers } from './helpers'
import { cleanPostAnswers, type PostAnswers } from './post'
import { cleanHeritageAnswers, type HeritageAnswers } from './heritage'

export const LOVES = ['elephants', 'dinosaurs', 'cricket', 'rockets', 'mangoes', 'trains', 'dancing', 'dragons'] as const

// Each place is a story world (sent to the story prompt as the theme) and
// gives the live cover its title.
export const PLACES: { phrase: string; title: (name: string) => string }[] = [
  { phrase: 'the floating islands', title: (n) => `${n} and the Floating Islands` },
  { phrase: 'the moon', title: (n) => `${n} Goes to the Moon` },
  { phrase: 'the bottom of the sea', title: (n) => `${n} under the Sea` },
  { phrase: 'a jungle in Kerala', title: (n) => `${n} and the Kerala Jungle` },
  { phrase: 'a palace in Rajasthan', title: (n) => `${n} and the Desert Palace` },
  { phrase: 'the snowy Himalayas', title: (n) => `${n} in the Snowy Mountains` },
]

export const MIN_AGE = 2
export const MAX_AGE = 10

export interface Draft {
  name: string
  age: string
  loves: string
  place: string
  lang: 'en' | 'hi'
  helper?: HelperAnswers | null
  /** StoryGennie Post (S10): occasion, sender, where and when. */
  post?: PostAnswers | null
  /** Heritage edition (S11): family language, grandparent, two homes. */
  heritage?: HeritageAnswers | null
}

export const DRAFT_KEY = 'sg-draft'
export const DRAFT_ID_KEY = 'sg-draft-id'
/** Fired on window when this tab changes the draft (storage events only cross tabs). */
export const DRAFT_EVENT = 'sg-draft'

export const EMPTY_DRAFT: Draft = { name: '', age: '', loves: LOVES[0], place: PLACES[0].phrase, lang: 'en' }

function clip(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max) : ''
}

/** Cleans a draft from an untrusted source (browser storage or a request body). */
export function cleanDraft(input: unknown): Draft {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const age = clip(o.age, 2).replace(/\D/g, '')
  const loves = clip(o.loves, 40)
  const place = clip(o.place, 60)
  return {
    name: clip(o.name, 40),
    age,
    loves: loves || EMPTY_DRAFT.loves,
    place: PLACES.some((p) => p.phrase === place) ? place : EMPTY_DRAFT.place,
    lang: o.lang === 'hi' ? 'hi' : 'en',
    helper: o.helper ? cleanHelperAnswers(o.helper) : null,
    post: o.post ? cleanPostAnswers(o.post) : null,
    heritage: o.heritage ? cleanHeritageAnswers(o.heritage) : null,
  }
}

/** The cover title for a draft. Falls back to a neutral name while blank. */
export function coverTitle(d: Pick<Draft, 'name' | 'place'>): string {
  const place = PLACES.find((p) => p.phrase === d.place) ?? PLACES[0]
  return place.title(d.name.trim() || 'Your child')
}

export function validAge(age: string): boolean {
  const n = Number(age)
  return Number.isInteger(n) && n >= MIN_AGE && n <= MAX_AGE
}

/** The create page's age groups ("4-5 years") for a single age. */
export function ageGroup(age: string): string {
  const n = Number(age)
  if (!validAge(age)) return ''
  if (n <= 3) return '2-3 years'
  if (n <= 5) return '4-5 years'
  if (n <= 7) return '6-7 years'
  return '8-10 years'
}

/** Reads the browser copy of the draft, if any. */
export function readLocalDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw ? cleanDraft(JSON.parse(raw)) : null
  } catch {
    return null
  }
}
