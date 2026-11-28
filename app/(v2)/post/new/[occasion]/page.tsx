import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { FlowFrame } from '@/app/components/v2'
import { getTopic } from '@/lib/server/topics'
import { PostAddress } from './PostAddress'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ occasion: string }> }): Promise<Metadata> {
  const o = await getTopic((await params).occasion, 'post')
  return { title: `${o?.title ?? 'Post'} · address the story · StoryGennie`, robots: { index: false } }
}

export default async function PostNewPage({ params }: { params: Promise<{ occasion: string }> }) {
  const occasion = await getTopic((await params).occasion, 'post')
  if (!occasion) notFound()
  return (
    <FlowFrame>
      <PostAddress occasion={{ slug: occasion.slug, title: occasion.title }} />
    </FlowFrame>
  )
}
