// Runs generation for an order the caller has already claimed with
// claimForGeneration (owner checked, payment confirmed). S3 moves this into
// an Inngest job; until then it runs inside the request.
import { generateStorybook } from '@/lib/generation/storybook'
import { generateLearningBook } from '@/lib/generation/learning-book'
import { ensureBookPdf, getStoryForOrder, sendBookReadyEmail } from './books'
import { setOrderStatus, type OrderRow } from './orders'

export async function fulfilOrder(order: OrderRow) {
  try {
    const book =
      order.book_type === 'coloringbook' ? await generateLearningBook(order) : await generateStorybook(order)
    await setOrderStatus(order.id, 'complete')

    // PDF + email: a failure here must not lose the finished book.
    try {
      const story = await getStoryForOrder(order.id)
      if (story) {
        await ensureBookPdf(order, story)
        await sendBookReadyEmail(order, story)
      }
    } catch (e) {
      console.error('PDF or email step failed:', e instanceof Error ? e.message : 'unknown')
    }
    return book
  } catch (e) {
    await setOrderStatus(order.id, 'failed')
    throw e
  }
}
