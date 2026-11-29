import { describe, expect, it } from 'vitest'
import {
  REGIONS,
  isArtStyle,
  isRegion,
  photoConsentText,
  regionFromCountry,
  regionStoryNote,
} from '@/lib/regions'
import { currencyFor, regionFromRequest, storyPriceFrom } from '@/lib/server/region'
import { formatPrice, type PriceRow } from '@/lib/pricing'
import { illustrationRequest } from '@/lib/generation/storybook'
import { mockClaudeText } from '@/lib/providers/mock-story'
import { buildPrompt } from '@/lib/story-prompts'

const row = (currency: string, amount: number, comingSoon = false): PriceRow => ({
  product: 'storybook_digital',
  flavour: 'standard',
  currency,
  amount_minor: amount,
  compare_at_minor: null,
  coming_soon: comingSoon,
})
const PRICES = [row('INR', 49900), row('USD', 1200), row('GBP', 0, true)]

describe('Regions', () => {
  it('maps countries to regions, India for everywhere else', () => {
    expect(regionFromCountry('US')).toBe('us')
    expect(regionFromCountry('gb')).toBe('uk')
    expect(regionFromCountry('DE')).toBe('eu')
    expect(regionFromCountry('IN')).toBe('in')
    expect(regionFromCountry('JP')).toBe('in')
    expect(regionFromCountry(null)).toBe('in')
    expect(isRegion('us')).toBe(true)
    expect(isRegion('xx')).toBe(false)
    expect(isArtStyle('modern-bold')).toBe(true)
    expect(isArtStyle('in the style of someone')).toBe(false)
  })

  it('reads the switcher cookie before the country header', () => {
    const req = (headers: Record<string, string>) => new Request('http://x/api', { headers })
    expect(regionFromRequest(req({ cookie: 'a=1; sg-region=uk', 'x-vercel-ip-country': 'US' }))).toBe('uk')
    expect(regionFromRequest(req({ 'x-vercel-ip-country': 'US' }))).toBe('us')
    expect(regionFromRequest(req({ cookie: 'sg-region=nope' }))).toBe('in')
  })

  it('charges in the region currency only when it has a live price', () => {
    expect(currencyFor('us', PRICES)).toBe('USD')
    expect(currencyFor('uk', PRICES)).toBe('INR') // GBP still coming soon
    expect(currencyFor('eu', PRICES)).toBe('INR') // no EUR row
    expect(storyPriceFrom('us', PRICES)).toEqual({ currency: 'USD', amountMinor: 1200, label: '$12' })
    expect(storyPriceFrom('uk', PRICES)?.label).toBe('₹499')
    expect(formatPrice(950, 'GBP')).toBe('£9.50')
    expect(formatPrice(1000, 'EUR')).toBe('€10')
  })
})

describe('Region in the prompts', () => {
  it('leaves Indian prompts exactly as before', () => {
    expect(regionStoryNote('in')).toBe('')
    const india = illustrationRequest('Meera flying a kite', null)
    expect(india.model).toBe('fal-ai/flux/schnell')
    expect(JSON.stringify(india)).toContain('Set in India with warm Indian cultural elements.')
    expect(JSON.stringify(india)).toContain('watercolor style')
    const withPhoto = JSON.stringify(illustrationRequest('Meera', 'https://x/photo.png'))
    expect(withPhoto).toContain('Traditional hand-painted watercolor')
  })

  it('gives a US book American spelling, setting and the Modern Bold style', () => {
    const note = regionStoryNote('us')
    expect(note).toContain('American English')
    expect(note).toContain('the United States')
    expect(note).toContain('Mom, Dad')
    const us = JSON.stringify(illustrationRequest('Sam on a swing', null, { region: 'us' }))
    expect(us).toContain('Modern picture book illustration')
    expect(us).toContain('American neighborhood')
    expect(us).not.toContain('India')
    // The parent's pick wins over the region default.
    expect(JSON.stringify(illustrationRequest('Sam', null, { region: 'us', style: 'nordic-calm' }))).toContain('Calm picture book')
  })

  it('heritage books keep both homes and only change the spelling', () => {
    const note = regionStoryNote('uk', 'heritage')
    expect(note).toContain('British English')
    expect(note).not.toContain('Indian places')
  })

  it('reaches the model: the mock writes Mom and favorite for a US prompt', () => {
    const p = buildPrompt({ childName: 'Sam', age: '4-5 years', gender: 'Boy', interests: 'trains', theme: 'the moon', pageCount: 2 })
    const text = mockClaudeText({ system: p.systemPrompt + regionStoryNote('us'), messages: [{ role: 'user', content: p.userPrompt }] })
    const story = JSON.parse(text)
    expect(story.pages[0].text).toContain('Mom')
    expect(story.pages[0].text).toContain('favorite')
    const uk = JSON.parse(mockClaudeText({ system: p.systemPrompt + regionStoryNote('uk'), messages: [{ role: 'user', content: p.userPrompt }] }))
    expect(uk.pages[0].text).toContain('favourite')
  })

  it('words the photo consent for each privacy law', () => {
    expect(photoConsentText(REGIONS.us.privacyLaw, 'Sam')).toContain('COPPA')
    expect(photoConsentText(REGIONS.uk.privacyLaw, 'Sam')).toContain('UK GDPR')
    expect(photoConsentText(REGIONS.eu.privacyLaw, 'Sam')).toContain('(GDPR)')
    expect(photoConsentText(REGIONS.in.privacyLaw, 'Sam')).toBe("I'm Sam's parent or guardian and I agree to this use of their photo.")
  })
})
