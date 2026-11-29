import { describe, expect, it } from 'vitest'
import { wordsOf } from '@/lib/reader'
import { normaliseCode } from '@/lib/server/referrals'

describe('reader', () => {
  it('splits a page into words with their offsets', () => {
    expect(wordsOf('Hold on  tight, Meera')).toEqual([
      { word: 'Hold', start: 0 },
      { word: 'on', start: 5 },
      { word: 'tight,', start: 9 },
      { word: 'Meera', start: 16 },
    ])
  })
})

describe('referral codes', () => {
  it('normalises what people type', () => {
    expect(normaliseCode(' meera-7q2x ')).toBe('MEERA-7Q2X')
    expect(normaliseCode("<script>")).toBe('SCRIPT')
    expect(normaliseCode(42)).toBe('')
  })
})
