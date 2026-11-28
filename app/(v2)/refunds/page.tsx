import type { Metadata } from 'next'
import { BackPages, BackHeading, Prose } from '@/app/components/v2/BackPages'
import { ContactLine } from '@/lib/contact'

export const metadata: Metadata = {
  title: 'Refunds and cancellations · StoryGennie',
  description: 'What happens if your StoryGennie book isn’t right: free repaint, then a full refund within 7 days.',
}

// DRAFT (OI-02): based on the policy suggested in the approved mockup.
// Owner confirms the policy before launch.
export default function RefundsPage() {
  return (
    <BackPages current="/refunds">
      <BackHeading kicker="the back pages">If it&apos;s not right</BackHeading>
      <Prose>
        <p>Every book is made for one child, so we want it to feel right.</p>
        <h2>First, we fix it</h2>
        <p>
          If the character doesn&apos;t look like your child, or something in the story is wrong, write to us and
          we&apos;ll repaint or rewrite it free.
        </p>
        <h2>Then, a full refund</h2>
        <p>
          If it still isn&apos;t right, write to us within 7 days of buying and we&apos;ll refund the full amount to
          the way you paid. Razorpay usually returns the money within 5 to 7 working days.
        </p>
        <h2>If the book never arrives</h2>
        <p>
          If you paid and your book wasn&apos;t made, you don&apos;t need to do anything special: use &ldquo;Try
          again&rdquo; in My books, or write to us and we&apos;ll finish it or refund you.
        </p>
        <h2>Cancelling</h2>
        <p>
          A book starts being made as soon as you pay, so there is nothing to cancel afterwards; the refund promise
          above still applies.
        </p>
        <p>
          Contact: <ContactLine />
        </p>
      </Prose>
    </BackPages>
  )
}
