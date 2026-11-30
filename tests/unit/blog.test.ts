import { describe, expect, it } from 'vitest'
import { BLOG_POSTS } from '@/lib/blog-data'
import { hasFullArticle } from '@/lib/blog-content'

describe('blog', () => {
  it('has a full article for every listed post', () => {
    for (const post of BLOG_POSTS) expect(hasFullArticle(post.slug), post.slug).toBe(true)
  })

  it('makes no "3x" style claims in titles or descriptions', () => {
    for (const post of BLOG_POSTS) {
      for (const text of [post.title, post.excerpt, post.metaTitle, post.metaDescription]) {
        expect(text, post.slug).not.toMatch(/\b\d+x\b/i)
      }
    }
  })
})
