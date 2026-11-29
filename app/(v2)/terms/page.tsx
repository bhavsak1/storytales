import type { Metadata } from 'next'
import { BackPages, BackHeading, Prose } from '@/app/components/v2/BackPages'
import { ContactLine } from '@/lib/contact'

export const metadata: Metadata = {
  title: 'Terms of use · StoryGennie',
  description: 'The short terms for using StoryGennie and keeping your personalised book.',
}

// DRAFT (OI-02): plain-language terms. Owner reviews before launch.
export default function TermsPage() {
  return (
    <BackPages current="/terms">
      <BackHeading kicker="the back pages">Terms of use</BackHeading>
      <Prose>
        <h2>The short version</h2>
        <p>
          You pay once and keep the book for personal use: read it, print it at home, and share it with family and
          friends. Please don&apos;t resell it.
        </p>
        <h2>What you add</h2>
        <ul>
          <li>Only add a child&apos;s photo if you are their parent or guardian, or have their permission.</li>
          <li>Don&apos;t add anything you don&apos;t have the right to use, or anything hurtful.</li>
          <li>The names and words you add are used only to make your book.</li>
        </ul>
        <h2>How books are made</h2>
        <p>
          Stories and pictures are made with AI and checked to be age-appropriate. Because each book is new, small
          surprises happen; if something isn&apos;t right, see our refund page and we&apos;ll fix it.
        </p>
        <h2>Payments</h2>
        <p>
          Prices are shown before you pay, in rupees or in dollars, pounds or euros depending on your region.
          Payments are processed by Razorpay (UPI and cards in India; cards elsewhere). Your bank may add its own
          foreign-exchange fee.
        </p>
        <h2>The service</h2>
        <p>
          We work hard to keep StoryGennie running, but we can&apos;t promise it will never be unavailable. Our
          responsibility for any problem is limited to what you paid for the book.
        </p>
        <h2>Law</h2>
        <p>These terms are governed by the laws of India. Courts in Maharashtra have jurisdiction.</p>
        <p>
          Questions? <ContactLine />
        </p>
      </Prose>
    </BackPages>
  )
}
