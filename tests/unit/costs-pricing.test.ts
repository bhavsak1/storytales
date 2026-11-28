import { describe, expect, it } from 'vitest'
import { claudeCost, imageCost } from '@/lib/server/costs'
import { formatPrice, priceOf, type PriceRow } from '@/lib/pricing'

describe('cost estimates', () => {
  it('prices Claude tokens per million', () => {
    const row = claudeCost('claude-sonnet-4-5', { input_tokens: 1_000_000, output_tokens: 100_000 })
    expect(row.cost_usd).toBeCloseTo(3 + 1.5)
  })
  it('prices images per call', () => {
    expect(imageCost('fal-ai/flux/schnell', 10).cost_usd).toBeCloseTo(0.03)
  })
  it('handles missing usage', () => {
    expect(claudeCost('unknown-model', null).cost_usd).toBe(0)
  })
})

describe('prices from the table', () => {
  const rows: PriceRow[] = [
    { product: 'storybook_digital', flavour: 'standard', currency: 'INR', amount_minor: 14900, compare_at_minor: 29900, coming_soon: false },
  ]
  it('formats rupees', () => {
    expect(formatPrice(119900)).toBe('₹1,199')
    expect(formatPrice(5000)).toBe('₹50')
  })
  it('joins a plan with its row', () => {
    expect(priceOf('storybook_digital', rows)).toMatchObject({ price: '₹149', originalPrice: '₹299', amountMinor: 14900, comingSoon: false })
  })
  it('treats a product with no row as not on sale', () => {
    expect(priceOf('storybook_print', rows)).toMatchObject({ price: '', amountMinor: null, comingSoon: true })
  })
})
