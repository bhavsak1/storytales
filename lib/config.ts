// Central app configuration. Read env vars here, not across the codebase.

export const config = {
  models: {
    // One place to upgrade the Claude model used everywhere.
    story: process.env.CLAUDE_STORY_MODEL || 'claude-sonnet-4-6',
    vision: process.env.CLAUDE_VISION_MODEL || 'claude-sonnet-4-6',
  },
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  // Estimated provider prices (USD), used only for the owner's cost report.
  // Check them against the Anthropic and fal.ai pricing pages and update here.
  costs: {
    claudePerMTok: {
      'claude-sonnet-4-6': { input: 3, output: 15 },
      'claude-sonnet-4-5': { input: 3, output: 15 }, // retired 2026-11-30; kept for older cost rows
    } as Record<string, { input: number; output: number }>,
    claudeDefault: { input: 3, output: 15 },
    perImage: {
      'fal-ai/flux/schnell': 0.003,
      'wan/v2.6/image-to-image': 0.05, // estimate: confirm on fal.ai
    } as Record<string, number>,
    imageDefault: 0.03,
    // For showing cost next to INR revenue. Set USD_TO_INR to today's rate.
    usdToInr: Number(process.env.USD_TO_INR) || 85,
    // S12: rough rates to show $/£/€ revenue in ₹ on the owner's report only.
    gbpToInr: Number(process.env.GBP_TO_INR) || 108,
    eurToInr: Number(process.env.EUR_TO_INR) || 92,
  },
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
