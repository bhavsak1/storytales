// Provider factories. Every route gets Claude, fal.ai, email and Razorpay from
// here, so AI_MODE=mock can swap all of them for free local fakes.
import Anthropic from '@anthropic-ai/sdk'
import Razorpay from 'razorpay'
import { Resend } from 'resend'
import { isMockMode, mockAssetOrigin } from '@/lib/config'
import { mockClaudeText, type CreateParams } from './mock-story'

// ── Claude ───────────────────────────────────
type MessagesApi = Pick<Anthropic, 'messages'>

export function getAnthropic(): MessagesApi {
  if (!isMockMode()) return new Anthropic()
  const mock = {
    messages: {
      create: async (params: CreateParams) => ({
        id: 'msg_mock',
        type: 'message',
        role: 'assistant',
        model: 'mock',
        content: [{ type: 'text', text: mockClaudeText(params) }],
        stop_reason: 'end_turn',
        // Rough token counts (4 chars ≈ 1 token) so cost tracking has data.
        usage: {
          input_tokens: Math.ceil(JSON.stringify(params.messages).length / 4),
          output_tokens: Math.ceil(mockClaudeText(params).length / 4),
        },
      }),
    },
  }
  return mock as unknown as MessagesApi
}

// ── fal.ai ───────────────────────────────────
type FalResult = { data: { images: { url: string }[] } }
export type FalLike = {
  subscribe: (model: string, opts: unknown) => Promise<FalResult>
  storage: { upload: (file: Blob) => Promise<string> }
}

export async function getFal(): Promise<FalLike> {
  if (!isMockMode()) {
    const { fal } = await import('@fal-ai/client')
    fal.config({ credentials: process.env.FAL_KEY })
    return fal as unknown as FalLike
  }
  let n = 0
  const origin = mockAssetOrigin()
  return {
    subscribe: async (model: string): Promise<FalResult> => {
      n += 1
      const file = model.includes('image-to-image') && n === 1 ? 'avatar' : 'page'
      return { data: { images: [{ url: `${origin}/mock/${file}.png?n=${n}` }] } }
    },
    storage: { upload: async () => `${origin}/mock/photo.png` },
  }
}

// ── Email (Resend) ───────────────────────────
type SendArgs = { from: string; to: string | string[]; subject: string; html?: string; [k: string]: unknown }
type EmailLike = { emails: { send: (a: SendArgs) => Promise<{ data: { id: string } | null; error: { message: string } | null }> } }

export type OutboxItem = SendArgs & { id: string; sentAt: string }
const g = globalThis as unknown as { __mockOutbox?: OutboxItem[] }

export function mockOutbox(): OutboxItem[] {
  if (!g.__mockOutbox) g.__mockOutbox = []
  return g.__mockOutbox
}

export function getEmail(): EmailLike {
  if (!isMockMode()) return new Resend(process.env.RESEND_API_KEY) as unknown as EmailLike
  return {
    emails: {
      send: async (args: SendArgs) => {
        const id = `email_mock_${mockOutbox().length + 1}`
        mockOutbox().push({ ...args, id, sentAt: new Date().toISOString() })
        return { data: { id }, error: null }
      },
    },
  }
}

// ── Razorpay ─────────────────────────────────
type OrderArgs = { amount: number; currency: string; receipt?: string; notes?: Record<string, string> }
type RazorpayLike = { orders: { create: (a: OrderArgs) => Promise<{ id: string; amount: number; currency: string }> } }

export function getRazorpay(): RazorpayLike {
  if (!isMockMode()) {
    return new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    }) as unknown as RazorpayLike
  }
  return {
    orders: {
      create: async (a: OrderArgs) => ({
        id: `order_mock_${Date.now()}`,
        amount: a.amount,
        currency: a.currency,
      }),
    },
  }
}
