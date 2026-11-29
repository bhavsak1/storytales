'use client'

import { useEffect, useState } from 'react'
import type { PriceRow } from '@/lib/pricing'

/** Live prices from the prices table. null while loading. */
export function usePrices(): PriceRow[] | null {
  const [prices, setPrices] = useState<PriceRow[] | null>(null)
  useEffect(() => {
    let live = true
    fetch('/api/prices')
      .then((r) => r.json())
      .then((d) => live && setPrices(d.prices ?? []))
      .catch(() => live && setPrices([]))
    return () => {
      live = false
    }
  }, [])
  return prices
}
