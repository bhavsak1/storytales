import { describe, expect, it } from 'vitest'
import { cleanPostAnswers, deliveryProblem, formatDelivery, utcToZoned, zonedToUtc } from '@/lib/post'
import { postEmailHtml } from '@/lib/delivery'

describe('post delivery times', () => {
  it('turns a local date and time into the right instant', () => {
    expect(zonedToUtc('2026-12-01', '07:00', 'Asia/Kolkata')!.toISOString()).toBe('2026-12-01T01:30:00.000Z')
    expect(zonedToUtc('2026-07-01', '07:00', 'Europe/London')!.toISOString()).toBe('2026-07-01T06:00:00.000Z')
    expect(zonedToUtc('2026-12-01', '07:00', 'Europe/London')!.toISOString()).toBe('2026-12-01T07:00:00.000Z')
    expect(zonedToUtc('2026-03-08', '19:30', 'America/New_York')!.toISOString()).toBe('2026-03-08T23:30:00.000Z')
    expect(zonedToUtc('2026-12-01', '25:00', 'Asia/Kolkata')).toBeNull()
    expect(zonedToUtc('2026-12-01', '07:00', 'Mars/Base')).toBeNull()
  })

  it('round-trips for the edit page', () => {
    const at = zonedToUtc('2026-11-30', '19:30', 'Asia/Kolkata')!
    expect(utcToZoned(at, 'Asia/Kolkata')).toEqual({ date: '2026-11-30', time: '19:30' })
    expect(formatDelivery(at, 'Asia/Kolkata')).toMatch(/30 Nov.*7:30.*pm.*\(India \(IST\)\)/i)
  })

  it('needs at least 5 minutes and at most a year', () => {
    const now = new Date('2026-11-28T10:00:00Z')
    expect(deliveryProblem(new Date('2026-11-28T10:02:00Z'), now)).toMatch(/5 minutes/)
    expect(deliveryProblem(new Date('2026-11-28T10:05:00Z'), now)).toBe('')
    expect(deliveryProblem(new Date('2028-01-01T00:00:00Z'), now)).toMatch(/year/)
    expect(deliveryProblem(null, now)).toBeTruthy()
  })
})

describe('post answers', () => {
  it('cleans what the browser sends', () => {
    const a = cleanPostAnswers({ occasion: 'diwali', from: ' <Nani> ', recipient: 'Family@Example.com', date: '2026-12-01', time: '7:00', timeZone: 'Nowhere' })!
    expect(a).toMatchObject({ from: 'Nani', recipient: 'family@example.com', date: '2026-12-01', time: '', timeZone: 'Asia/Kolkata' })
    expect(cleanPostAnswers({ occasion: 'DROP TABLE' })).toBeNull()
  })

  it('escapes the family’s text in the email', () => {
    const html = postEmailHtml({ to: 'a@b.c', toName: '<b>Meera</b>', fromName: 'Nani & Nana', occasion: 'Diwali', note: '<script>', title: 'T', link: 'https://x' })
    expect(html).not.toContain('<b>Meera')
    expect(html).not.toContain('<script>')
    expect(html).toContain('Nani &amp; Nana')
  })
})
