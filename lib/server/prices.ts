import { createClient } from '@supabase/supabase-js'
import type { PriceRow } from '@/lib/pricing'

const COLUMNS = 'product, flavour, currency, amount_minor, compare_at_minor, coming_soon'

/**
 * Active prices, read with the public (anon) key: prices are public and the
 * table's RLS allows reading active rows. Returns [] if Supabase isn't set up
 * (e.g. a CI build), so pages still render.
 */
export async function getPrices(): Promise<PriceRow[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return []
  try {
    const { data, error } = await createClient(url, key, { auth: { persistSession: false } })
      .from('prices')
      .select(COLUMNS)
    return error ? [] : ((data ?? []) as PriceRow[])
  } catch {
    return []
  }
}

/** The amount to charge for a product. Throws if it isn't on sale. */
export async function chargeFor(product: string, currency = 'INR', flavour = 'standard'): Promise<number> {
  const row = (await getPrices()).find((p) => p.product === product && p.currency === currency && p.flavour === flavour)
  if (!row || row.coming_soon) throw new Error(`No live price for ${product}`)
  return row.amount_minor
}
