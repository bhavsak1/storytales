// Central app configuration. Read env vars here, not across the codebase.

export const config = {
  models: {
    // One place to upgrade the Claude model used everywhere.
    story: process.env.CLAUDE_STORY_MODEL || 'claude-sonnet-4-5',
    vision: process.env.CLAUDE_VISION_MODEL || 'claude-sonnet-4-5',
  },
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
}

/**
 * AI_MODE=mock swaps Claude, fal.ai, Resend and Razorpay for local fakes so
 * development and tests cost nothing. It can never be on in production.
 */
export function isMockMode(): boolean {
  const mock = process.env.AI_MODE === 'mock'
  if (mock && process.env.VERCEL_ENV === 'production') {
    throw new Error('AI_MODE=mock is not allowed in production')
  }
  return mock
}

/** Where mock illustrations are served from (the local app itself). */
export function mockAssetOrigin(): string {
  return new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').origin
}
