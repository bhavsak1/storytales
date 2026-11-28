import { afterEach, describe, expect, it, vi } from 'vitest'
import { isMockMode } from '@/lib/config'
import { validateExternalUrl } from '@/lib/security'

afterEach(() => vi.unstubAllEnvs())

describe('mock mode guard', () => {
  it('is off by default', () => {
    vi.stubEnv('AI_MODE', '')
    expect(isMockMode()).toBe(false)
  })

  it('refuses to run in Vercel production', () => {
    vi.stubEnv('AI_MODE', 'mock')
    vi.stubEnv('VERCEL_ENV', 'production')
    expect(() => isMockMode()).toThrow(/not allowed in production/)
  })
})

describe('SSRF guard', () => {
  it('blocks localhost outside mock mode', async () => {
    vi.stubEnv('AI_MODE', '')
    await expect(validateExternalUrl('http://localhost:3000/mock/page.png')).rejects.toThrow()
  })

  it('allows only the app itself in mock mode', async () => {
    vi.stubEnv('AI_MODE', 'mock')
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000')
    await expect(validateExternalUrl('http://localhost:3000/mock/page.png')).resolves.toContain('/mock/page.png')
    await expect(validateExternalUrl('http://localhost:9999/x')).rejects.toThrow()
  })
})
