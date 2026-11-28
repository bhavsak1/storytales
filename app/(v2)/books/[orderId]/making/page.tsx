import type { Metadata } from 'next'
import { MakingScreen } from './MakingScreen'

export const metadata: Metadata = { title: 'Making your book · StoryGennie', robots: { index: false } }

export default async function MakingPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params
  return <MakingScreen key={orderId} orderId={orderId} />
}
