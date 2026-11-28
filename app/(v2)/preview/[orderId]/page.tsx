import type { Metadata } from 'next'
import { PreviewScreen } from './PreviewScreen'

export const metadata: Metadata = {
  title: 'Your preview · StoryGennie',
  robots: { index: false },
}

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>
  searchParams: Promise<{ t?: string | string[] }>
}) {
  const { orderId } = await params
  const { t } = await searchParams
  return <PreviewScreen key={orderId} orderId={orderId} token={typeof t === 'string' ? t : null} />
}
