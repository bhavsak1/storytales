// post/deliver: waits until the post's date and time, then sends it. If the
// parent edited the post, a newer event exists and this one does nothing.
// If the book isn't ready yet, it checks again every 5 minutes for an hour.
import { inngest } from '@/lib/inngest'
import { deliverPost, POST_DELIVER } from '@/lib/server/posts'

export const postDeliver = inngest.createFunction(
  { id: 'post-deliver', triggers: [{ event: POST_DELIVER }] },
  async ({ event, step }) => {
    const { deliveryId, version, deliverAt } = event.data as { deliveryId: string; version: number; deliverAt: string }
    await step.sleepUntil('wait-for-delivery-time', new Date(deliverAt))
    for (let i = 0; i < 12; i++) {
      const result = await step.run(`deliver-${i}`, () => deliverPost(deliveryId, version))
      if (result !== 'wait') return { result }
      await step.sleep(`book-not-ready-${i}`, '5m')
    }
    return { result: 'book-not-ready' }
  }
)
