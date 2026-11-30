import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://storygennie.com';

  return {
    rules: {
      userAgent: ['*',
        'GPTBot',
        'OAI-SearchBot',
        'ChatGPT-User',
        'PerplexityBot',
        'ClaudeBot',
        'Claude-SearchBot',
        'Claude-User',
        'anthropic-ai',
        'Google-Extended',
        'Applebot-Extended',
        'Bingbot'],
      allow: '/',
      // S13: private flow pages too (they are also noindex).
      disallow: [
        '/api/',
        '/orders/',
        '/auth/',
        '/login/',
        '/admin',
        '/start',
        '/preview/',
        '/checkout/',
        '/books',
        '/voice/',
        '/post/open/',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
