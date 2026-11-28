import type { Metadata } from 'next'
import { ReaderScreen } from './ReaderScreen'

export const metadata: Metadata = { title: 'Read the book · StoryGennie', robots: { index: false } }

export default async function ReadPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>
  searchParams: Promise<{ t?: string | string[] }>
}) {
  const { orderId } = await params
  const { t } = await searchParams
  return <ReaderScreen key={orderId} orderId={orderId} token={typeof t === 'string' ? t : null} />
}
