import { serve } from 'inngest/next'
import { inngest } from '@/lib/inngest'
import { bookGenerate } from '@/lib/jobs/book-generate'
import { cleanupChildPhotos } from '@/lib/jobs/cleanup'
import { postDeliver } from '@/lib/jobs/post-deliver'

// Long enough for one step (story or illustrations) per request.
export const maxDuration = 300

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [bookGenerate, cleanupChildPhotos, postDeliver],
})
