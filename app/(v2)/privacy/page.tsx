import type { Metadata } from 'next'
import { BackPages, BackHeading, Prose } from '@/app/components/v2/BackPages'
import { ContactLine } from '@/lib/contact'

export const metadata: Metadata = {
  title: 'Privacy policy · StoryGennie',
  description: 'What StoryGennie collects to make your child’s book, how photos are handled and deleted, and your choices.',
}

// DRAFT (OI-02): plain-language policy written from how the app works today.
// Owner reviews before launch.
export default function PrivacyPage() {
  return (
    <BackPages current="/privacy">
      <BackHeading kicker="the back pages">Privacy policy</BackHeading>
      <Prose>
        <p>
          StoryGennie makes personalised picture books. This page explains, in plain words, what we collect to make
          a book, what we do with it, and what you can ask us to do.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li>Your email address, so you can sign in and we can send you the book.</li>
          <li>What you type into the story: your child&apos;s first name, age, the things they love, and any note for the first page.</li>
          <li>A photo of your child, only if you choose to add one.</li>
          <li>Payment confirmation from Razorpay. We never see or store your card or UPI details.</li>
          <li>Basic, anonymous usage statistics (which pages are visited), to improve the site.</li>
        </ul>

        <h2>Photos of children</h2>
        <ul>
          <li>Only a parent or guardian should add a photo of a child.</li>
          <li>The photo is kept in private storage. It is never public and is only opened through short-lived links.</li>
          <li>It is used to check it is a clear photo and to draw the storybook character.</li>
          <li>It is deleted automatically within 7 days of upload.</li>
          <li>We don&apos;t sell it, share it for advertising, or use it to train AI models.</li>
        </ul>

        <h2>Who helps us make the book</h2>
        <p>We use a small number of services to run StoryGennie. Each only gets what it needs for its job:</p>
        <ul>
          <li>Supabase: sign-in, the database and private file storage.</li>
          <li>Anthropic (Claude): writes the story and checks photos.</li>
          <li>fal.ai: paints the illustrations.</li>
          <li>Razorpay: takes payments.</li>
          <li>Resend: sends emails such as &ldquo;your book is ready&rdquo;.</li>
          <li>Vercel and Inngest: host the website and run background tasks.</li>
          <li>Google Analytics: anonymous visit statistics.</li>
        </ul>

        <h2>How long we keep things</h2>
        <ul>
          <li>Photos: deleted within 7 days.</li>
          <li>Your books: kept so you can read and download them from My books, until you ask us to delete them.</li>
          <li>Payment records: kept as required by Indian tax and accounting law.</li>
        </ul>

        <h2>Your choices</h2>
        <p>
          You can ask us for a copy of your data, to correct it, or to delete your account and books. Write to us
          and we&apos;ll do it within 30 days. Contact: <ContactLine />
        </p>

        <h2>Changes</h2>
        <p>If we change this policy we&apos;ll update this page and, for important changes, email you.</p>
      </Prose>
    </BackPages>
  )
}
