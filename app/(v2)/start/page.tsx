import type { Metadata } from 'next'
import { FlowFrame } from '@/app/components/v2'
import { StartFlow } from './StartFlow'

export const metadata: Metadata = {
  title: 'Add a photo · StoryGennie',
  robots: { index: false },
}

export default function StartPage() {
  return (
    <FlowFrame>
      <StartFlow />
    </FlowFrame>
  )
}
