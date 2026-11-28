import type { Metadata } from 'next'
import { CheckoutScreen } from './CheckoutScreen'

export const metadata: Metadata = { title: 'Keep the book · StoryGennie', robots: { index: false } }

export default async function CheckoutPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params
  return <CheckoutScreen key={orderId} orderId={orderId} />
}
