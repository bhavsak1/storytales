import { serve } from 'inngest/next'
import { inngest } from '@/lib/inngest'
import { generateStory } from '@/lib/functions'
import { cleanupChildPhotos } from '@/lib/jobs/cleanup'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [generateStory, cleanupChildPhotos],
})
