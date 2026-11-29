import { describe, expect, it, vi } from 'vitest'
import { falRejectionDetail, isFalRejection, paintPage } from '@/lib/generation/storybook'
import { CostMeter } from '@/lib/server/costs'
import type { FalLike } from '@/lib/providers'

const refused = Object.assign(new Error('Unprocessable Entity'), {
  status: 422,
  body: { detail: [{ type: 'content_policy_violation', loc: ['body', 'prompt'], msg: 'see https://fal.ai/x refused' }] },
})

function fakeFal(...outcomes: (string | Error)[]) {
  const calls: string[] = []
  const fal: FalLike = {
    subscribe: async (model: string) => {
      calls.push(model)
      const next = outcomes.shift()
      if (next instanceof Error) throw next
      return { data: { images: [{ url: next ?? 'https://img/default.png' }] } }
    },
    storage: { upload: async () => '' },
  }
  return { fal, calls }
}

describe('a refused picture request does not fail the book', () => {
  it('reads the fal rejection safely, without URLs', () => {
    expect(isFalRejection(refused)).toBe(true)
    expect(isFalRejection(new Error('network'))).toBe(false)
    expect(falRejectionDetail(refused)).toEqual([
      { type: 'content_policy_violation', loc: ['body', 'prompt'], msg: 'see [url] refused' },
    ])
  })

  it('retries once without the photo when the photo request is refused', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { fal, calls } = fakeFal(refused, 'https://img/plain.png')
    const url = await paintPage(fal, new CostMeter('book'), 'a girl on a boat', 'https://photo/signed')
    expect(url).toBe('https://img/plain.png')
    expect(calls).toEqual(['wan/v2.6/image-to-image', 'fal-ai/flux/schnell'])
  })

  it('leaves the page without a picture when both are refused', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { fal } = fakeFal(refused, refused)
    expect(await paintPage(fal, new CostMeter('book'), 'scene', 'https://photo/signed')).toBeNull()
  })

  it('still throws other errors so the job retries', async () => {
    const { fal } = fakeFal(new Error('fetch failed'))
    await expect(paintPage(fal, new CostMeter('book'), 'scene', 'https://photo/signed')).rejects.toThrow('fetch failed')
  })
})
