'use client'

import Script from 'next/script'
import { useEffect } from 'react'

type Handler = (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => void
type Options = { order_id: string; handler: Handler; modal?: { ondismiss?: () => void } }

/**
 * Loads Razorpay Checkout. With NEXT_PUBLIC_AI_MODE=mock it installs a fake
 * window.Razorpay that "pays" instantly with a server-signed test signature,
 * so the real verify-payment code runs in tests.
 */
export default function PaymentScript() {
  const mock = process.env.NEXT_PUBLIC_AI_MODE === 'mock'

  useEffect(() => {
    if (!mock) return
    class MockRazorpay {
      private opts: Options
      constructor(opts: Options) {
        this.opts = opts
      }
      on() {}
      async open() {
        const paymentId = `pay_mock_${Date.now()}`
        const res = await fetch('/api/dev/mock-sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: this.opts.order_id, paymentId }),
        })
        const { signature } = await res.json()
        this.opts.handler({
          razorpay_payment_id: paymentId,
          razorpay_order_id: this.opts.order_id,
          razorpay_signature: signature,
        })
      }
    }
    ;(window as unknown as { Razorpay: unknown }).Razorpay = MockRazorpay
  }, [mock])

  if (mock) return null
  return <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
}
