import type { Metadata } from 'next'
import { FlowFrame } from '@/app/components/v2'
import { VoiceRecorder } from './VoiceRecorder'

export const metadata: Metadata = { title: 'Read the story in your voice · StoryGennie', robots: { index: false } }

export default async function VoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>
  searchParams: Promise<{ t?: string }>
}) {
  const [{ orderId }, { t }] = await Promise.all([params, searchParams])
  return (
    <FlowFrame>
      <VoiceRecorder orderId={orderId} token={t ?? ''} />
    </FlowFrame>
  )
}
