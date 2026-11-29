// Starts book generation. In production this sends an Inngest event. For
// local development and tests (INNGEST_INLINE=1, never in production) the job
// runs in this server process right after the response, same steps, no retries.
import { after } from 'next/server'
import { inngest } from '@/lib/inngest'
import { BOOK_GENERATE, handleGenerationFailure, runBookGeneration } from './book-generate'

export function isInlineJobs(): boolean {
  const inline = process.env.INNGEST_INLINE === '1'
  if (inline && process.env.VERCEL_ENV === 'production') {
    throw new Error('INNGEST_INLINE is not allowed in production')
  }
  return inline
}

export async function enqueueBookGeneration(orderId: string, attempt: number): Promise<void> {
  if (isInlineJobs()) {
    after(async () => {
      try {
        await runBookGeneration(orderId, { run: (_name, fn) => fn() })
      } catch (e) {
        await handleGenerationFailure(orderId, e instanceof Error ? e.message : 'unknown')
      }
    })
    return
  }
  // The id makes a repeated send for the same attempt a no-op in Inngest.
  await inngest.send({ id: `book-generate-${orderId}-${attempt}`, name: BOOK_GENERATE, data: { orderId } })
}
