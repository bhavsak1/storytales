// Delivery channels for StoryGennie Post (S10). OI-07 lean: email first;
// WhatsApp has the same interface and is switched on once a provider is chosen.
import { getEmail } from '@/lib/providers'
import { escapeHtml } from '@/lib/server/books'

export interface PostMessage {
  to: string
  toName: string
  fromName: string
  occasion: string
  note: string
  title: string
  link: string
}

export interface DeliveryChannel {
  name: 'email' | 'whatsapp'
  send(m: PostMessage): Promise<void>
}

export function postEmailHtml(m: PostMessage): string {
  const to = escapeHtml(m.toName)
  const from = escapeHtml(m.fromName)
  return `
  <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 32px 20px; background: #F4ECDF; color: #1E2A5A;">
    <p style="font-size: 14px; letter-spacing: .1em; text-transform: uppercase; margin: 0 0 8px;">StoryGennie Post · ${escapeHtml(m.occasion)}</p>
    <h1 style="font-size: 30px; margin: 0 0 12px;">${from} posted ${to} a story</h1>
    <p style="font-size: 18px; margin: 0 0 20px;"><em>${escapeHtml(m.title)}</em>, with ${to} as the hero.</p>
    ${m.note ? `<p style="font-size: 17px; font-style: italic; margin: 0 0 20px;">“${escapeHtml(m.note)}”</p>` : ''}
    <p style="margin: 28px 0;"><a href="${m.link}" style="background: #1E2A5A; color: #F4ECDF; padding: 14px 26px; border-radius: 4px; text-decoration: none; font-size: 18px;">Open it together</a></p>
    <p style="font-size: 13px; color: #5C5040;">The link works for 90 days. Read it aloud, or save the PDF.</p>
  </div>`
}

const email: DeliveryChannel = {
  name: 'email',
  async send(m) {
    const { error } = await getEmail().emails.send({
      from: 'StoryGennie Post <onboarding@resend.dev>',
      to: m.to,
      subject: `${m.fromName} posted ${m.toName} a story`,
      html: postEmailHtml(m),
    })
    if (error) throw new Error('email failed')
  },
}

const whatsapp: DeliveryChannel = {
  name: 'whatsapp',
  async send() {
    throw new Error('WhatsApp delivery is not set up yet')
  },
}

export function channelFor(name: string): DeliveryChannel {
  return name === 'whatsapp' ? whatsapp : email
}
