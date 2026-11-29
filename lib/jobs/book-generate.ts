// book/generate: makes the paid book on the server, step by step, so it is
// finished even if the parent closes the tab. Each step is safe to retry.
import { inngest } from '@/lib/inngest'
import { getEmail } from '@/lib/providers'
import { writeStorybook, illustrateStorybook } from '@/lib/generation/storybook'
import { writeLearningBook, illustrateLearningBook } from '@/lib/generation/learning-book'
import { getAdminClient } from '@/lib/server/admin'
import { ensureBookPdf, getStoryForOrder, sendBookReadyEmail } from '@/lib/server/books'
import { claimForGeneration, getOrder, transition, type OrderRow } from '@/lib/server/orders'

export const BOOK_GENERATE = 'book/generate'

/** The subset of Inngest's `step` the job uses, so it can also run inline. */
export interface StepLike {
  run<T>(name: string, fn: () => Promise<T>): Promise<T>
}

async function loadOrder(orderId: string): Promise<OrderRow> {
  const order = await getOrder(orderId)
  if (!order) throw new Error('Order not found')
  return order
}

export async function runBookGeneration(orderId: string, step: StepLike) {
  const claimed = await step.run('claim', () => claimForGeneration(orderId))
  if (!claimed) return { skipped: true }

  const storyId = await step.run('write-story', async () => {
    const order = await loadOrder(orderId)
    return order.book_type === 'coloringbook' ? writeLearningBook(order) : writeStorybook(order)
  })

  await step.run('illustrate', async () => {
    const order = await loadOrder(orderId)
    return order.book_type === 'coloringbook'
      ? illustrateLearningBook(order, storyId)
      : illustrateStorybook(order, storyId)
  })

  await step.run('build-pdf', async () => {
    const order = await loadOrder(orderId)
    const story = await getStoryForOrder(orderId)
    if (!story) throw new Error('Story missing')
    return ensureBookPdf(order, story)
  })

  await step.run('mark-ready', () => transition(orderId, ['generating'], 'ready'))

  await step.run('email', async () => {
    const order = await loadOrder(orderId)
    if (order.email_sent_at) return false
    const story = await getStoryForOrder(orderId)
    if (!story) return false
    await sendBookReadyEmail(order, story)
    await getAdminClient().from('orders').update({ email_sent_at: new Date().toISOString() }).eq('id', orderId)
    return true
  })

  return { ready: true }
}

/** Marks the order failed (the parent sees a retry button) and tells the owner. */
export async function handleGenerationFailure(orderId: string, reason: string) {
  await transition(orderId, ['paid', 'generating'], 'failed')
  const to = process.env.OWNER_ALERT_EMAIL
  if (!to) return
  try {
    // Order id only: no child names or parent details in alerts.
    await getEmail().emails.send({
      from: 'StoryGennie <onboarding@resend.dev>',
      to,
      subject: `Book generation failed (order ${orderId.slice(0, 8)})`,
      html: `<p>Book generation failed after retries.</p><p>Order: <code>${orderId}</code></p><p>Reason: ${reason
        .replace(/[<>&]/g, '')
        .slice(0, 300)}</p><p>The parent sees a "Try again" button. You can also retry from the orders table.</p>`,
    })
  } catch {
    console.error('Owner alert email failed')
  }
}

export const bookGenerate = inngest.createFunction(
  {
    id: 'book-generate',
    retries: 3,
    triggers: [{ event: BOOK_GENERATE }],
    onFailure: async ({ event, error }) => {
      const orderId = (event.data.event.data as { orderId: string }).orderId
      await handleGenerationFailure(orderId, error?.message || 'unknown')
    },
  },
  async ({ event, step }) => {
    const { orderId } = event.data as { orderId: string }
    return runBookGeneration(orderId, step as unknown as StepLike)
  }
)
