import { describe, expect, it } from 'vitest'
import { routeOf, scrub } from '@/lib/server/errors'

describe('Error scrubbing', () => {
  it('removes emails, ids, urls, tokens and long numbers', () => {
    expect(
      scrub('No book for a.b+c@mail.co.in, order 3f2a1b4c-1111-2222-3333-444455556666 at https://x.co/p.png?sig=1 (order_Mock123) 98765432 eyJhbGciOi.eyJzdWIi.sig')
    ).toBe('No book for [email], order [id] at [url] ([id]) [n] [token]')
    expect(scrub('<b>x</b>'.repeat(100)).length).toBeLessThanOrEqual(300)
  })

  it('groups routes without ids or query strings', () => {
    expect(routeOf('/read/3f2a1b4c-1111-2222-3333-444455556666?t=abc')).toBe('/read/[id]')
    expect(routeOf('/app/api/read/[orderId]/route')).toBe('/app/api/read/[orderId]/route')
    expect(routeOf('')).toBe('/')
  })
})
