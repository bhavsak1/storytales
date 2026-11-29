import type { Metadata } from 'next'
import { BackPages, BackHeading, Prose } from '@/app/components/v2/BackPages'
import { site } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Contact · StoryGennie',
  description: 'Talk to a person at StoryGennie about your book, a refund or your data.',
}

export default function ContactPage() {
  const any = site.contactEmail || site.whatsapp
  return (
    <BackPages current="/contact">
      <BackHeading kicker="the back pages">Talk to a person</BackHeading>
      <Prose>
        <p>Krunal reads every message.</p>
        <ul>
          {site.contactEmail && (
            <li>
              Email: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
            </li>
          )}
          {site.whatsapp && (
            <li>
              WhatsApp: <a href={`https://wa.me/${site.whatsapp.replace(/\D/g, '')}`} rel="noopener">{site.whatsapp}</a>
            </li>
          )}
          <li>Based in {site.place}</li>
        </ul>
        {!any && <p>Our contact email and WhatsApp number are being set up and will appear here.</p>}
        <p>For a refund or to delete your data, tell us the email you signed in with.</p>
      </Prose>
    </BackPages>
  )
}
