import { beforeAll, describe, expect, it } from 'vitest'
import { signPreviewLink, verifyPreviewLink } from '@/lib/server/preview-link'
import { nowLabel, parseStoryJson, previewExpiresAt } from '@/lib/generation/preview'

beforeAll(() => {
  process.env.PREVIEW_LINK_SECRET = 'unit-test-secret'
})

const ID = '0b711f80-a9cc-4f00-9ad4-1dc9d00487be'

describe('preview links', () => {
  it('opens its own order until it expires', () => {
    const exp = new Date(Date.now() + 60_000)
    const t = signPreviewLink(ID, exp)
    expect(verifyPreviewLink(ID, t)).toBe(true)
    expect(verifyPreviewLink('1b711f80-a9cc-4f00-9ad4-1dc9d00487be', t)).toBe(false)
    expect(verifyPreviewLink(ID, t, new Date(exp.getTime() + 1000))).toBe(false)
  })
  it('rejects tampering', () => {
    const t = signPreviewLink(ID, new Date(Date.now() + 60_000))
    const [exp, sig] = t.split('.')
    expect(verifyPreviewLink(ID, `${Number(exp) + 3600}.${sig}`)).toBe(false)
    // Change the first character to a different one (a fixed 'x' is a no-op when the signature starts with 'x').
    const swapped = sig[0] === 'x' ? 'y' : 'x'
    expect(verifyPreviewLink(ID, `${exp}.${swapped}${sig.slice(1)}`)).toBe(false)
    expect(verifyPreviewLink(ID, undefined)).toBe(false)
    expect(verifyPreviewLink(ID, 'garbage')).toBe(false)
  })
})

describe('preview helpers', () => {
  it('expires 24 hours after painting', () => {
    expect(previewExpiresAt('2026-11-28T10:00:00Z')!.toISOString()).toBe('2026-11-29T10:00:00.000Z')
    expect(previewExpiresAt(null)).toBeNull()
  })
  it('labels what is being painted', () => {
    expect(nowLabel('The tiny elephant flapped its golden wings.')).toBe('the tiny elephant flapped…')
    expect(nowLabel('')).toBe('the first page…')
  })
  it('repairs a cut-off story', () => {
    const raw = '```json\n{"title":"T","pages":[{"page":1,"text":"a"},{"page":2,"text":"b'
    expect(parseStoryJson(raw).pages).toHaveLength(1)
  })
})

describe('family links', () => {
  it('a preview link never opens the reader, and the other way round', async () => {
    const { signLink, verifyLink } = await import('@/lib/server/preview-link')
    const exp = new Date(Date.now() + 60_000)
    expect(verifyLink('read', ID, signLink('read', ID, exp))).toBe(true)
    expect(verifyLink('read', ID, signLink('preview', ID, exp))).toBe(false)
    expect(verifyLink('preview', ID, signLink('read', ID, exp))).toBe(false)
  })
})
