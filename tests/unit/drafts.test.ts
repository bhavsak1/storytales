import { describe, expect, it } from 'vitest'
import { ageGroup, cleanDraft, coverTitle, validAge } from '@/lib/drafts'

describe('home sentence drafts', () => {
  it('cleans untrusted input', () => {
    expect(cleanDraft({ name: '  <i>Meera</i> ', age: '5', loves: 'elephants', place: 'the moon', lang: 'hi' })).toEqual({
      name: 'iMeera/i',
      age: '5',
      loves: 'elephants',
      place: 'the moon',
      lang: 'hi',
      helper: null,
      post: null,
      heritage: null,
    })
    expect(cleanDraft(null)).toMatchObject({ name: '', age: '', place: 'the floating islands', lang: 'en' })
    expect(cleanDraft({ name: 'x'.repeat(100) }).name).toHaveLength(40)
    expect(cleanDraft({ place: 'Mars' }).place).toBe('the floating islands')
  })

  it('titles the cover from the name and place', () => {
    expect(coverTitle({ name: 'Meera', place: 'the floating islands' })).toBe('Meera and the Floating Islands')
    expect(coverTitle({ name: '', place: 'the moon' })).toBe('Your child Goes to the Moon')
  })

  it('maps an age to the create page age group', () => {
    expect(validAge('1')).toBe(false)
    expect(validAge('11')).toBe(false)
    expect(ageGroup('3')).toBe('2-3 years')
    expect(ageGroup('5')).toBe('4-5 years')
    expect(ageGroup('7')).toBe('6-7 years')
    expect(ageGroup('10')).toBe('8-10 years')
    expect(ageGroup('')).toBe('')
  })
})
