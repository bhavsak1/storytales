import { NextResponse } from 'next/server'
import { config } from '@/lib/config'
import { getEmail } from '@/lib/providers'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, requestIp, unauthorized } from '@/lib/server/auth'
import { escapeHtml } from '@/lib/server/books'
import { getOwnOrder } from '@/lib/server/orders'
import { signPreviewLink } from '@/lib/server/preview-link'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'
import { PREVIEW_HOURS } from '@/lib/generation/preview'

const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i

// "Email me the link": sends the guest a link that opens their preview on
// any device for 24 hours. Only the order's owner can ask, at most 5 a day.
export async function POST(request: Request, ctx: { params: Promise<{ orderId: string }> }) {
  const user = await getRequestUser(request)
  if (!user) return unauthorized()
  const { orderId } = await ctx.params
  const order = await getOwnOrder(user.id, orderId)
  if (!order || !['draft', 'previewed'].includes(order.status)) {
    return NextResponse.json({ error: 'Preview not found.' }, { status: 404 })
  }
  const body = await request.json().catch(() => ({}))
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  if (!EMAIL.test(email)) return NextResponse.json({ error: 'Please check the email address.' }, { status: 400 })
  if (!(await consumeLimit('emailLink', [`user:${user.id}`, `ip:${requestIp(request)}`]))) return tooMany()

  const expires = new Date(Date.now() + PREVIEW_HOURS * 60 * 60 * 1000)
  const link = `${config.appUrl}/preview/${order.id}?t=${signPreviewLink(order.id, expires)}`
  // Kept so checkout can offer it later; the guest typed it for this order.
  await getAdminClient()
    .from('orders')
    .update({ details: { ...order.details, email } })
    .eq('id', order.id)

  const name = escapeHtml(order.child_name || 'your child')
  const { error } = await getEmail().emails.send({
    from: 'StoryGennie <onboarding@resend.dev>',
    to: email,
    subject: `${order.child_name || 'Your child'}'s first pages`,
    html: `<div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 20px; background: #F4EDE1; color: #1E2A5A;">
  <h1 style="font-family: Georgia, serif; font-size: 26px; margin: 0 0 12px;">${name}'s first pages</h1>
  <p style="font-size: 16px; line-height: 1.6; margin: 0 0 24px;">Here is the link to the preview you made. It stays open for 24 hours.</p>
  <p style="margin: 0 0 24px;"><a href="${link}" style="background: #1E2A5A; color: #F4EDE1; padding: 14px 24px; border-radius: 4px; text-decoration: none; font-size: 17px; display: inline-block;">Open the preview</a></p>
  <p style="font-size: 13px; color: #5A5F78; margin: 0;">You got this email because someone asked for it on storygennie.com. If that wasn't you, ignore it.</p>
</div>`,
  })
  if (error) return NextResponse.json({ error: 'Could not send the email. Please try again.' }, { status: 502 })
  return NextResponse.json({ sent: true })
}
