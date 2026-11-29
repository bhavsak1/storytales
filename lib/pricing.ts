// Plan names, copy and features live here. Prices do NOT: they come from the
// `prices` table (see lib/server/prices.ts and /api/prices), so the owner can
// change a price without a deploy.

export interface PriceRow {
  product: string
  flavour: string
  currency: string
  amount_minor: number
  compare_at_minor: number | null
  coming_soon: boolean
}

export interface StoryPlan {
  product: string            // key in the prices table
  name: string
  desc: string
  features: string[]
  popular: boolean
  value: string              // delivery type key: 'digital', 'print', 'both'
  emoji: string
  shortDesc: string          // short description for delivery picker
}

export interface ColorbookPlan {
  product: string
  name: string
  desc: string
  emoji: string
}

export const STORY_PLANS: StoryPlan[] = [
  {
    product: 'storybook_digital',
    name: 'Digital PDF',
    desc: 'Download instantly. Read on any device.',
    features: ['Personalized story', 'AI illustrations', 'PDF download', 'Email delivery'],
    popular: true,
    value: 'digital',
    emoji: '📲',
    shortDesc: 'Download instantly',
  },
  {
    product: 'storybook_print',
    name: 'Printed Hardcover',
    desc: 'Premium full-color book delivered to your door.',
    features: ['Everything in Digital', 'Hardcover print', 'Ships in 5-7 days', 'Gift ready'],
    popular: false,
    value: 'print',
    emoji: '📦',
    shortDesc: 'Ships in 5-7 days',
  },
  {
    product: 'storybook_both',
    name: 'Both',
    desc: 'Best value — PDF now, hardcover later.',
    features: ['Everything included', 'PDF instantly', 'Hardcover shipped', 'Best value'],
    popular: false,
    value: 'both',
    emoji: '🎁',
    shortDesc: 'PDF + hardcover',
  },
]

export const COLORBOOK_PLAN: ColorbookPlan = {
  product: 'colorbook_digital',
  name: 'Digital PDF',
  desc: 'Download instantly & print at home',
  emoji: '🖨️',
}

/** The product a book type is charged as today (digital only for now). */
export function productFor(bookType: 'storybook' | 'coloringbook'): string {
  return bookType === 'coloringbook' ? COLORBOOK_PLAN.product : 'storybook_digital'
}

export function formatPrice(minor: number, currency = 'INR'): string {
  const major = minor / 100
  if (currency === 'INR') return `₹${major.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
  // Whole amounts without ".00": $12, £9.50.
  const digits = Number.isInteger(major) ? 0 : 2
  return new Intl.NumberFormat('en', { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(major)
}

export interface Priced {
  price: string              // '' until prices load or if missing
  originalPrice?: string
  amountMinor: number | null
  comingSoon: boolean
}

/** Joins a plan with its row from the prices table. */
export function priceOf(product: string, prices: PriceRow[] | null, currency = 'INR', flavour = 'standard'): Priced {
  const row = prices?.find((p) => p.product === product && p.currency === currency && p.flavour === flavour)
  if (!row) return { price: '', amountMinor: null, comingSoon: prices !== null }
  return {
    price: formatPrice(row.amount_minor, row.currency),
    originalPrice: row.compare_at_minor ? formatPrice(row.compare_at_minor, row.currency) : undefined,
    amountMinor: row.amount_minor,
    comingSoon: row.coming_soon,
  }
}
