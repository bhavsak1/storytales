'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import PaymentScript from '@/app/components/PaymentScript'
import { Button, FlowFrame } from '@/app/components/v2'
import { supabase } from '@/lib/supabase'
import { trackFunnel } from '@/lib/analytics'

// S8 "This book belongs to": the guest picks where to keep the book (Google
// or an emailed code), may add a friend's code or mark it as a gift, then
// pays with Razorpay. Signing in moves the guest's preview to the account.

type Preview = {
  childName: string
  title: string
  pages: unknown[]
  morePages: number
  post?: { toName: string; fromName: string; when: string; recipient: string | null } | null
}
type Quote = {
  currency?: string
  codeDiscount: number
  credit: number
  code: string | null
  codeNote: string | null
  label: { price: string; codeDiscount: string; credit: string; total: string }
}
type Account = { anonymous: boolean; email: string | null } | null

const GUEST_KEY = 'sg-guest-token'

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Razorpay: any
  }
}

async function currentAccount(): Promise<Account> {
  const { data } = await supabase.auth.getUser()
  if (!data.user) return null
  return { anonymous: !!data.user.is_anonymous, email: data.user.email ?? null }
}

/** Keep the guest's session token so the preview can be claimed after sign-in. */
async function rememberGuest(orderId: string) {
  const { data } = await supabase.auth.getSession()
  if (data.session && data.session.user.is_anonymous) {
    sessionStorage.setItem(GUEST_KEY, JSON.stringify({ orderId, token: data.session.access_token }))
  }
}

async function claimIfNeeded(orderId: string): Promise<void> {
  const raw = sessionStorage.getItem(GUEST_KEY)
  if (!raw) return
  const { orderId: forOrder, token } = JSON.parse(raw) as { orderId: string; token: string }
  if (forOrder !== orderId) return
  await fetch(`/api/orders/${orderId}/claim`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ guestToken: token }),
  })
  sessionStorage.removeItem(GUEST_KEY)
}

export function CheckoutScreen({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [account, setAccount] = useState<Account | undefined>(undefined)
  const [preview, setPreview] = useState<Preview | null | 'expired'>(null)
  const [quote, setQuote] = useState<Quote | null>(null)
  const [code, setCode] = useState('')
  const [appliedCode, setAppliedCode] = useState('')
  const [gift, setGift] = useState(false)
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [status, setStatus] = useState('')
  const [paying, setPaying] = useState(false)

  const load = useCallback(async () => {
    const acc = await currentAccount()
    if (acc && !acc.anonymous) await claimIfNeeded(orderId)
    setAccount(acc)
    const res = await fetch(`/api/previews/${orderId}`, { cache: 'no-store' })
    if (res.status === 410) return setPreview('expired')
    const json = await res.json().catch(() => null)
    if (json?.state === 'unlocked') return router.replace(`/books/${orderId}/making`)
    setPreview(res.ok && json?.state === 'ready' ? json : 'expired')
  }, [orderId, router])

  useEffect(() => {
    // Loading reads the session and the server; state is set after it returns.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  useEffect(() => {
    if (!preview || preview === 'expired') return
    let stop = false
    const q = appliedCode ? `?code=${encodeURIComponent(appliedCode)}` : ''
    fetch(`/api/orders/${orderId}/quote${q}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (stop) return
        setQuote(j)
        // S13 funnel: the "unlock" step, with the price they were shown.
        if (j?.total) trackFunnel('begin_checkout', orderId, { currency: j.currency ?? 'INR', value: j.total / 100 })
      })
    return () => {
      stop = true
    }
  }, [orderId, preview, appliedCode, account])

  if (account === undefined || preview === null) return <FlowFrame tone="ink"><div className="min-h-[60vh]" /></FlowFrame>
  if (preview === 'expired') {
    return (
      <FlowFrame>
        <div className="max-w-[560px] mx-auto px-4 py-16 flex flex-col gap-4">
          <h1 className="m-0 font-serif text-[32px]">This preview has expired</h1>
          <p className="m-0">Previews are kept for 24 hours. You can paint a new one in a minute.</p>
          <Link href="/" className="font-bold">Start again</Link>
        </div>
      </FlowFrame>
    )
  }

  const signedIn = !!account && !account.anonymous
  const name = preview.childName
  const totalPages = preview.pages.length + preview.morePages

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('Sending…')
    await rememberGuest(orderId)
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    if (error) return setStatus('Could not send the code. Please check the email and try again.')
    setOtpSent(true)
    setStatus(`We sent a 6-digit code to ${email.trim()}.`)
  }

  const verify = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('Checking…')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: otp.trim(), type: 'email' })
    if (error) return setStatus('That code didn’t work. Please check it, or send a new one.')
    setStatus('')
    setOtpSent(false)
    await load()
  }

  const google = async () => {
    await rememberGuest(orderId)
    const next = `/checkout/${orderId}`
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    })
    if (error) setStatus('Google sign-in isn’t available right now. Please use your email.')
  }

  const pay = async () => {
    if (!signedIn) return setStatus('Please choose where to keep the book first.')
    setPaying(true)
    setStatus('')
    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ orderId, childName: name, referralCode: appliedCode, gift }),
    })
    const order = await res.json().catch(() => ({}))
    if (!res.ok || !order.razorpayOrderId) {
      setPaying(false)
      return setStatus(order.error || 'Could not start the payment. Please try again.')
    }
    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'StoryGennie',
      description: `${preview.title} for ${name}`,
      order_id: order.razorpayOrderId,
      prefill: { email: account?.email ?? '' },
      theme: { color: '#1E2A5A' },
      handler: async (r: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
        const v = await fetch('/api/verify-payment', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(r),
        })
        // S13 funnel: paid. GA4's purchase event, deduplicated by transaction_id.
        trackFunnel('purchase', orderId, { currency: order.currency, value: order.amount / 100, transaction_id: r.razorpay_order_id })
        // Even if this check fails, the webhook confirms the payment; the
        // making screen shows the real state either way.
        router.push(`/books/${orderId}/making${v.ok ? '' : '?check=1'}`)
      },
      modal: { ondismiss: () => setPaying(false) },
    })
    rzp.on?.('payment.failed', () => {
      setPaying(false)
      setStatus('The payment didn’t go through. Nothing was charged. Please try again.')
    })
    rzp.open()
  }

  return (
    <FlowFrame tone="ink">
      <PaymentScript />
      <div className="max-w-[560px] mx-auto px-4 py-4 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={`/preview/${orderId}`}
            className="w-12 h-12 flex-none rounded-full border-2 border-paper/40 text-paper no-underline flex items-center justify-center"
          >
            <span aria-hidden="true">‹</span>
            <span className="sr-only">Back to the preview</span>
          </Link>
          <p className="m-0 font-hand text-xl text-turmeric">one last page before the story goes on</p>
        </div>

        <section className="bg-paper text-ink rounded-[3px] p-5 flex flex-col gap-5">
          <div className="border-[3px] border-double border-ink p-5 text-center flex flex-col gap-2">
            <h1 className="m-0 text-xs font-bold tracking-[0.2em] uppercase">This book belongs to</h1>
            <p className="m-0 font-serif text-[38px] leading-none text-vermilion-strong">{name}</p>
            <p className="m-0 text-sm text-muted">
              {preview.title} · {totalPages} pages · English
            </p>
          </div>

          {preview.post && (
            <div data-testid="postmark" className="border-2 border-dashed border-vermilion-strong rounded-[4px] p-3 text-[15px] flex flex-col gap-1">
              <p className="m-0 font-bold">Posted on {preview.post.when}</p>
              <p className="m-0">
                From {preview.post.fromName}
                {preview.post.recipient ? <> to <strong>{preview.post.recipient}</strong></> : null}. Edit anything until it&apos;s posted.
              </p>
            </div>
          )}

          <dl className="m-0 flex flex-col gap-1.5 border-b border-dashed border-rule pb-4">
            <div className="flex justify-between items-baseline">
              <dt className="font-bold text-[15px]">Keep the whole book</dt>
              <dd className="m-0 font-serif text-[30px]">{quote?.label.price ?? '…'}</dd>
            </div>
            {!!quote?.codeDiscount && (
              <div className="flex justify-between text-[15px]">
                <dt>Friend&apos;s code {quote.code}</dt>
                <dd className="m-0">− {quote.label.codeDiscount}</dd>
              </div>
            )}
            {!!quote?.credit && (
              <div className="flex justify-between text-[15px]">
                <dt>Your referral credit</dt>
                <dd className="m-0">− {quote.label.credit}</dd>
              </div>
            )}
            {!!(quote?.codeDiscount || quote?.credit) && (
              <div className="flex justify-between font-bold">
                <dt>You pay</dt>
                <dd className="m-0" data-testid="total">{quote.label.total}</dd>
              </div>
            )}
          </dl>

          {signedIn ? (
            <p className="m-0 text-[15px]">
              We&apos;ll keep it for <strong>{account?.email}</strong> under My books.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <h2 className="m-0 text-[15px] font-bold">Where should we keep it for you?</h2>
              <button
                type="button"
                onClick={google}
                className="min-h-12 border-2 border-ink rounded-[4px] bg-paper-light font-bold text-ink cursor-pointer"
              >
                Continue with Google
              </button>
              {!otpSent ? (
                <form onSubmit={sendCode} className="flex gap-2">
                  <label htmlFor="checkout-email" className="sr-only">Your email</label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="or your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="min-h-12 flex-1 min-w-0 px-3 border-2 border-rule rounded-[4px] bg-paper-light"
                  />
                  <button type="submit" className="min-h-12 px-4 rounded-[4px] bg-paper-dark border-0 font-bold text-ink cursor-pointer">
                    Send code
                  </button>
                </form>
              ) : (
                <form onSubmit={verify} className="flex gap-2">
                  <label htmlFor="checkout-otp" className="sr-only">6-digit code</label>
                  <input
                    id="checkout-otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="min-h-12 flex-1 min-w-0 px-3 border-2 border-ink rounded-[4px] bg-paper-light tracking-[0.3em]"
                  />
                  <button type="submit" className="min-h-12 px-4 rounded-[4px] bg-ink text-paper border-0 font-bold cursor-pointer">
                    Confirm
                  </button>
                </form>
              )}
            </div>
          )}

          <label className="flex items-center gap-3 text-[15px] cursor-pointer">
            <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} className="w-5 h-5" />
            <span>
              <strong>It&apos;s a gift</strong> <span className="text-muted">(add a message after paying)</span>
            </span>
          </label>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              setAppliedCode(code.trim())
            }}
            className="flex gap-2 items-center"
          >
            <label htmlFor="checkout-code" className="text-[15px] font-bold flex-none">
              Friend&apos;s code
            </label>
            <input
              id="checkout-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="optional"
              className="min-h-11 flex-1 min-w-0 px-3 border-2 border-rule rounded-[4px] bg-paper-light uppercase"
            />
            <button type="submit" className="min-h-11 px-3 rounded-[4px] bg-paper-dark border-0 font-bold text-ink cursor-pointer">
              Apply
            </button>
          </form>
          {quote?.codeNote && appliedCode && <p className="m-0 -mt-3 text-sm text-vermilion-strong">{quote.codeNote}</p>}

          <Button variant="vermilion" size="lg" onClick={pay} disabled={paying || !quote} className="w-full mt-4">
            {paying ? 'Opening payment…' : `Pay ${quote?.label.total ?? ''} & turn the page`}
          </Button>
          <p role="status" className="m-0 min-h-5 text-sm text-center font-bold text-vermilion-strong">
            {status}
          </p>
          <p className="m-0 text-xs text-center text-muted">
            {quote?.currency && quote.currency !== 'INR' ? `Cards in ${quote.currency}` : 'UPI · cards · wallets'} via Razorpay ·{' '}
            <Link href="/refunds">refund policy</Link>
          </p>
        </section>
      </div>
    </FlowFrame>
  )
}
