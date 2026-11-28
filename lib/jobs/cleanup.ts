import { inngest } from '@/lib/inngest'
import { deleteOldChildPhotos } from '@/lib/server/storage'
import { deleteOldDrafts } from '@/lib/server/drafts'

// Child photos and avatars are deleted 7 days after upload (CLAUDE.md rule 5).
// Home-page drafts (a child's first name and age) go after 30 days untouched.
export const cleanupChildPhotos = inngest.createFunction(
  { id: 'child-photos-cleanup', triggers: [{ cron: 'TZ=Asia/Kolkata 0 3 * * *' }] },
  async ({ step }) => {
    const removed = await step.run('delete-old-photos', () => deleteOldChildPhotos())
    const drafts = await step.run('delete-old-drafts', () => deleteOldDrafts())
    return { removed, drafts }
  }
)
