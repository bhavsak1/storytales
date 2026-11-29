// Which region a visitor is in (S12), and what the book costs there.
// Order: the switcher's cookie, then the visitor's country (Vercel's
// x-vercel-ip-country header), then India.
import { cookies, headers } from 'next/headers'
import { formatPrice, type PriceRow } from '@/lib/pricing'
import { DEFAULT_REGION, REGIONS, REGION_COOKIE, isRegion, regionFromCountry, type Currency, type RegionCode } from '@/lib/regions'
import { getPrices } from './prices'

function cookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

/** For route handlers. */
export function regionFromRequest(request: Request): RegionCode {
  const chosen = cookieValue(request.headers.get('cookie'), REGION_COOKIE)
  if (isRegion(chosen)) return chosen
  return regionFromCountry(request.headers.get('x-vercel-ip-country'))
}

/** For server components and pages. Makes the page render per request. */
export async function getRegion(): Promise<RegionCode> {
  try {
    const chosen = (await cookies()).get(REGION_COOKIE)?.value
    if (isRegion(chosen)) return chosen
    return regionFromCountry((await headers()).get('x-vercel-ip-country'))
  } catch {
    return DEFAULT_REGION
  }
}

const STORY_PRODUCT = 'storybook_digital'

/**
 * The currency a region pays in: its own, once the owner has a live price for
 * it, otherwise rupees (Razorpay takes international cards in ₹ too).
 */
export function currencyFor(region: RegionCode, prices: PriceRow[], product = STORY_PRODUCT): Currency {
  const own = REGIONS[region].currency
  const live = prices.some((p) => p.product === product && p.currency === own && p.flavour === 'standard' && !p.coming_soon)
  return live ? own : 'INR'
}

export interface RegionPrice {
  currency: Currency
  amountMinor: number
  label: string
}

/** The storybook price for a region, or null if none is on sale. */
export function storyPriceFrom(region: RegionCode, prices: PriceRow[]): RegionPrice | null {
  const currency = currencyFor(region, prices)
  const row = prices.find((p) => p.product === STORY_PRODUCT && p.currency === currency && p.flavour === 'standard' && !p.coming_soon)
  return row ? { currency, amountMinor: row.amount_minor, label: formatPrice(row.amount_minor, currency) } : null
}

export async function storyPriceFor(region: RegionCode): Promise<RegionPrice | null> {
  return storyPriceFrom(region, await getPrices())
}
