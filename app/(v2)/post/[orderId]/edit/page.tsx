import type { Metadata } from 'next'
import { FlowFrame } from '@/app/components/v2'
import { PostEdit } from './PostEdit'

export const metadata: Metadata = { title: 'Change the post · StoryGennie', robots: { index: false } }

export default async function PostEditPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params
  return (
    <FlowFrame>
      <PostEdit orderId={orderId} />
    </FlowFrame>
  )
}
