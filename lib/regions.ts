// Regions (S12). A region is a small pack the site and the story engine read:
// currency, spelling, everyday setting, family words, festivals, the default
// house illustration style and the privacy law that applies. Safe to import
// in the browser: no secrets, no server calls.
//
// OI-11 lean ("full region packs after India is proven"): these packs are
// deliberately light. They change spelling, setting, style and currency; the
// fuller packs (regional Post moments, local names lists) come later.

export type RegionCode = 'in' | 'us' | 'uk' | 'eu'
export type Currency = 'INR' | 'USD' | 'GBP' | 'EUR'
export type ArtStyle = 'soft-watercolour' | 'folk-bright' | 'modern-bold' | 'nordic-calm'
export type PrivacyLaw = 'DPDP' | 'COPPA' | 'UK GDPR' | 'GDPR'

export interface Region {
  code: RegionCode
  /** Shown in the switcher, e.g. "United States". */
  name: string
  /** In a sentence: "lives in the United States". */
  inName: string
  /** Short label on the pill, e.g. "US". */
  short: string
  currency: Currency
  symbol: string
  /** For number and date formatting. */
  locale: string
  spelling: 'Indian English' | 'American English' | 'British English'
  privacyLaw: PrivacyLaw
  defaultStyle: ArtStyle
  /** ISO country codes that map to this region (from the visitor's IP country). */
  countries: string[]
  /** Everyday detail for the story prompt. Empty for India: the prompts are already Indian. */
  setting: string
  familyWords: string
  festivals: string[]
  /** One line for the illustration prompt. */
  imageSetting: string
}

const EU_COUNTRIES = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU',
  'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'CH',
]

export const REGIONS: Record<RegionCode, Region> = {
  in: {
    code: 'in',
    inName: 'India',
    name: 'India',
    short: 'IN',
    currency: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    spelling: 'Indian English',
    privacyLaw: 'DPDP',
    defaultStyle: 'soft-watercolour',
    countries: ['IN'],
    setting: '',
    familyWords: 'Mummy, Papa, Dadi, Nani',
    festivals: ['Diwali', 'Holi', 'Eid', 'Pongal', 'Christmas'],
    imageSetting: 'Set in India with warm Indian cultural elements.',
  },
  us: {
    code: 'us',
    inName: 'the United States',
    name: 'United States',
    short: 'US',
    currency: 'USD',
    symbol: '$',
    locale: 'en-US',
    spelling: 'American English',
    privacyLaw: 'COPPA',
    defaultStyle: 'modern-bold',
    countries: ['US'],
    setting:
      'everyday American family life: a backyard, the school bus, a neighborhood park, pancakes on a Saturday, a library story hour, a farmers market, fall leaves, a snowy front yard',
    familyWords: 'Mom, Dad, Grandma, Grandpa',
    festivals: ['Thanksgiving', 'Halloween', 'the Fourth of July', 'Christmas', 'Diwali', 'Eid', 'Hanukkah'],
    imageSetting: 'Set in a warm, everyday American neighborhood.',
  },
  uk: {
    code: 'uk',
    inName: 'the United Kingdom',
    name: 'United Kingdom',
    short: 'UK',
    currency: 'GBP',
    symbol: '£',
    locale: 'en-GB',
    spelling: 'British English',
    privacyLaw: 'UK GDPR',
    defaultStyle: 'soft-watercolour',
    countries: ['GB', 'IM', 'JE', 'GG'],
    setting:
      'everyday British family life: a back garden, the walk to school, a rainy afternoon, the local park, a seaside day out, a red bus, tea with Grandma, wellies and puddles',
    familyWords: 'Mum, Dad, Grandma, Grandad',
    festivals: ['Bonfire Night', 'Christmas', 'Easter', 'Diwali', 'Eid', 'Pancake Day'],
    imageSetting: 'Set in a cosy, everyday British town.',
  },
  eu: {
    code: 'eu',
    inName: 'Europe',
    name: 'Europe',
    short: 'EU',
    currency: 'EUR',
    symbol: '€',
    locale: 'en-IE',
    spelling: 'British English',
    privacyLaw: 'GDPR',
    defaultStyle: 'nordic-calm',
    countries: EU_COUNTRIES,
    setting:
      'everyday European family life: a town square, a bicycle ride, a bakery in the morning, a park by the river, a train journey, a snowy winter market',
    familyWords: 'Mum, Dad, Grandma, Grandpa',
    festivals: ['Christmas', 'Easter', 'Diwali', 'Eid', 'a summer festival'],
    imageSetting: 'Set in a friendly European town.',
  },
}

export const REGION_LIST: Region[] = [REGIONS.in, REGIONS.us, REGIONS.uk, REGIONS.eu]
export const DEFAULT_REGION: RegionCode = 'in'
/** The visitor's chosen region. Not a secret: it only picks currency and spelling. */
export const REGION_COOKIE = 'sg-region'

export function isRegion(v: unknown): v is RegionCode {
  return typeof v === 'string' && v in REGIONS
}

/** The region for an ISO country code; India for anywhere we don't serve yet. */
export function regionFromCountry(country: string | null | undefined): RegionCode {
  const cc = (country ?? '').toUpperCase()
  return REGION_LIST.find((r) => r.countries.includes(cc))?.code ?? DEFAULT_REGION
}

// ── House illustration styles ─────────────────
// Never "in the style of" a named illustrator, studio or brand (docs/flavours.md).

export interface ArtStyleInfo {
  id: ArtStyle
  name: string
  desc: string
  /** Opening of the illustration prompt. */
  prompt: string
}

export const ART_STYLES: Record<ArtStyle, ArtStyleInfo> = {
  'soft-watercolour': {
    id: 'soft-watercolour',
    name: 'Soft Watercolour',
    desc: 'Loose brushwork, soft bleeding edges, textured paper.',
    // The house look the site has always used (S12 keeps India unchanged).
    prompt:
      'Traditional hand-painted watercolor and loose-ink narrative illustration on textured paper. Featuring loose brushwork and soft, bleeding color edges. Soft, pen-and-ink or soft graphite outlines with variable weight. The entire image has a vignette composition with rough, bleeding watercolor wash edges against a textured white paper background. Special attention to the bleeding edges where the color fields meet, making sure they look natural and not contained. No clean vector lines or tight boundaries.',
  },
  'folk-bright': {
    id: 'folk-bright',
    name: 'Folk Bright',
    desc: 'Bold flat colour and folk-art patterns.',
    prompt:
      'Bright folk-art picture book illustration. Flat, saturated colors, decorative patterns on clothes, leaves and skies, simple stylised shapes, gentle hand-drawn outlines, warm and joyful.',
  },
  'modern-bold': {
    id: 'modern-bold',
    name: 'Modern Bold',
    desc: 'Clean shapes, confident colour, a little grain.',
    prompt:
      'Modern picture book illustration. Clean rounded shapes, confident saturated colors, soft grain texture, simple expressive faces, clear composition with plenty of space.',
  },
  'nordic-calm': {
    id: 'nordic-calm',
    name: 'Nordic Calm',
    desc: 'Muted colours, soft pencil, lots of quiet space.',
    prompt:
      'Calm picture book illustration. Muted, gentle palette, soft colored-pencil texture, simple rounded shapes, lots of quiet white space, cosy and peaceful.',
  },
}

export const ART_STYLE_LIST: ArtStyleInfo[] = Object.values(ART_STYLES)

export function isArtStyle(v: unknown): v is ArtStyle {
  return typeof v === 'string' && v in ART_STYLES
}

/**
 * Added to the end of the story's system prompt for regions outside India.
 * India returns '' so its prompts are exactly as before.
 */
export function regionStoryNote(code: RegionCode, flavour = 'story'): string {
  const r = REGIONS[code]
  if (code === 'in') return ''
  const spelling = `Use ${r.spelling} spelling and words throughout (family words: ${r.familyWords}).`
  // Heritage books are about an Indian family abroad: keep both homes, change only the spelling.
  if (flavour === 'heritage') return `\n\nREGION: The family lives in ${r.inName}. ${spelling}`
  return `

REGION (this takes precedence over any setting rule above): The family lives in ${r.inName}. Where the instructions above ask for Indian places, foods or festivals, ground the story in ${r.setting} instead. If a festival fits the theme, choose from: ${r.festivals.join(', ')}. ${spelling} Keep the child's name, interests and theme exactly as given.`
}

// ── Photo consent wording per privacy law ─────
// Shown on the photo sheet; the law is saved with the consent record.

export function photoConsentText(law: PrivacyLaw, childName: string): string {
  switch (law) {
    case 'COPPA':
      return `I'm ${childName}'s parent or legal guardian. Under the US Children's Online Privacy Protection Act (COPPA), I give my consent for StoryGennie to collect and use this photo of my child only to draw them in this book, as described above. I can ask for it to be deleted at any time.`
    case 'UK GDPR':
    case 'GDPR':
      return `I'm ${childName}'s parent or legal guardian, and I give my consent (${law}) for this photo of my child to be used only to draw them in this book, as described above. I can withdraw it and ask for it to be deleted at any time.`
    default:
      return `I'm ${childName}'s parent or guardian and I agree to this use of their photo.`
  }
}
