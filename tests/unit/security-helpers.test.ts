import { describe, expect, it } from 'vitest'
import { isOwnPhotoPath } from '@/lib/server/storage'
import { hashKey } from '@/lib/server/rate-limit'
import { safeNext } from '@/lib/safe-next'

const me = '11111111-1111-1111-1111-111111111111'

describe('photo paths', () => {
  it('accepts only files in the caller’s own folder', () => {
    expect(isOwnPhotoPath(me, `${me}/1700000000000-avatar.png`)).toBe(true)
    expect(isOwnPhotoPath(me, `22222222-2222-2222-2222-222222222222/x.png`)).toBe(false)
    expect(isOwnPhotoPath(me, `${me}/../other/x.png`)).toBe(false)
    expect(isOwnPhotoPath(me, `${me}/a/b.png`)).toBe(false)
    expect(isOwnPhotoPath(me, 'https://evil.example/x.png')).toBe(false)
    expect(isOwnPhotoPath(me, null)).toBe(false)
  })
})

describe('rate limit keys', () => {
  it('never stores the raw value', () => {
    const h = hashKey('ip:203.0.113.9')
    expect(h).toMatch(/^[0-9a-f]{64}$/)
    expect(h).not.toContain('203.0.113.9')
  })
})

describe('login redirect', () => {
  it('keeps people on this site', () => {
    expect(safeNext('/orders')).toBe('/orders')
    expect(safeNext('//evil.example')).toBe('/create')
    expect(safeNext('@evil.example')).toBe('/create')
    expect(safeNext('https://evil.example')).toBe('/create')
    expect(safeNext('/\\evil.example')).toBe('/create')
    expect(safeNext(null)).toBe('/create')
  })
})
