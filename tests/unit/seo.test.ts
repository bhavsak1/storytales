import { describe, expect, it } from 'vitest'
import { BLOG_POSTS } from '@/lib/blog-data'
import { hasFullArticle } from '@/lib/blog-content'
import { HOME_LANGUAGES } from '@/app/components/home/RegionLanding'

describe('SEO helpers (S13)', () => {
  it('knows which blog posts have a full article', () => {
    expect(hasFullArticle('best-birthday-return-gift-idea-personalized-ai-storybooks')).toBe(true)
    expect(hasFullArticle('no-such-post')).toBe(false)
    // Every post in the listing is either written or summary-only; nothing else.
    for (const post of BLOG_POSTS) expect(typeof hasFullArticle(post.slug)).toBe('boolean')
  })

  it('lists every regional home page in the shared hreflang set', () => {
    expect(HOME_LANGUAGES).toEqual({ 'en-IN': '/', 'en-US': '/us', 'en-GB': '/uk', 'x-default': '/' })
  })
})
