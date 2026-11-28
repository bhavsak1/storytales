import { inngest } from '@/lib/inngest'
import { deleteOldChildPhotos } from '@/lib/server/storage'

// Child photos and avatars are deleted 7 days after upload (CLAUDE.md rule 5).
export const cleanupChildPhotos = inngest.createFunction(
  { id: 'child-photos-cleanup', triggers: [{ cron: 'TZ=Asia/Kolkata 0 3 * * *' }] },
  async ({ step }) => {
    const removed = await step.run('delete-old-photos', () => deleteOldChildPhotos())
    return { removed }
  }
)
