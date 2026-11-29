import type { Metadata } from 'next'
import { PostOpen } from './PostOpen'

export const metadata: Metadata = { title: 'A story for you · StoryGennie Post', robots: { index: false } }

export default async function PostOpenPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>
  searchParams: Promise<{ t?: string }>
}) {
  const [{ orderId }, { t }] = await Promise.all([params, searchParams])
  return <PostOpen orderId={orderId} token={t ?? null} />
}
