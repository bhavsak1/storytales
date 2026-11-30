// ── Blog content registry ──
// Maps slugs → React components for full article bodies.
// Register every full article here. Posts without one use the fallback in [slug]/page.tsx
// and are kept out of search (noindex, not in the sitemap) until their article is added.

import type { ComponentType } from 'react'
import BirthdayReturnGiftsContent from './blog-posts/birthday-return-gifts'
import AiChildrensStorytellingContent from './blog-posts/ai-childrens-storytelling'
import PersonalizedBooksReadingContent from './blog-posts/personalized-books-reading'
import BedtimeHeroStoriesContent from './blog-posts/bedtime-hero-stories'
import ImaginationAiStorybooksContent from './blog-posts/imagination-ai-storybooks'
import FestivalGiftsContent from './blog-posts/festival-gifts'

export const BLOG_CONTENT: Record<string, ComponentType> = {
  'best-birthday-return-gift-idea-personalized-ai-storybooks': BirthdayReturnGiftsContent,
  'how-ai-is-revolutionizing-childrens-storytelling': AiChildrensStorytellingContent,
  'why-personalized-books-boost-kids-reading-habits': PersonalizedBooksReadingContent,
  'bedtime-stories-that-make-kids-the-hero': BedtimeHeroStoriesContent,
  'spark-your-childs-imagination-with-ai-storybooks': ImaginationAiStorybooksContent,
  'best-personalized-gifts-for-indian-festivals-diwali-rakhi': FestivalGiftsContent,
}

/**
 * Returns the content component for a given blog slug, or null if none exists.
 * When null, the [slug]/page.tsx renders a generic fallback.
 */
export function getBlogContent(slug: string): ComponentType | null {
  return BLOG_CONTENT[slug] ?? null
}

/**
 * True once a post has its full article. Posts without one show only a short
 * summary, so they stay out of the sitemap and are marked noindex until written.
 */
export function hasFullArticle(slug: string): boolean {
  return slug in BLOG_CONTENT
}
