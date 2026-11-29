import { after, NextResponse } from 'next/server'
import { getRequestUser, requestIp, unauthorized } from '@/lib/server/auth'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'
import { createDraftOrder } from '@/lib/server/preview'
import { isOwnPhotoPath, signedPhotoUrl } from '@/lib/server/storage'
import { paintPreview } from '@/lib/generation/preview'
import { cleanHelperAnswers } from '@/lib/helpers'
import { getTopic, getTopicForPrompt } from '@/lib/server/topics'
import { cleanPostAnswers, deliveryProblem, validEmail, zonedToUtc } from '@/lib/post'
import { getAdminClient } from '@/lib/server/admin'
import type { FlavourFields } from '@/lib/server/preview'
import { cleanHeritageAnswers } from '@/lib/heritage'
import { REGIONS, isArtStyle } from '@/lib/regions'
import { currencyFor, regionFromRequest } from '@/lib/server/region'
import { getPrices } from '@/lib/server/prices'

// Long enough for Claude plus two paintings.
export const maxDuration = 300

// Starts the free 2-page preview for the signed-in user (a guest is an
// anonymous Supabase user). The order is created first as a draft so the
// painting screen can follow its real progress.
//  - { background: true }: returns { orderId } at once and paints after the
//    response (the v2 guest flow polls /api/previews/<id>).
//  - otherwise: waits and returns the pages (the v1 /create page).
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()
    if (!(await consumeLimit('preview', [`user:${user.id}`, `ip:${requestIp(request)}`]))) return tooMany()

    const body = await request.json()
    const photoPath = isOwnPhotoPath(user.id, body.photoPath) ? (body.photoPath as string) : null
    let extra: FlavourFields | null = null
    // Helper books (S9): the topic must be a live one; answers are cleaned.
    let helper = body.flavour === 'helper' ? cleanHelperAnswers(body.helper) : null
    if (body.flavour === 'helper') {
      const topic = helper ? await getTopic(helper.topic) : null
      if (!topic) return NextResponse.json({ error: 'Please pick a topic.' }, { status: 400 })
      helper = { ...helper!, topic: topic.slug }
      extra = { flavour: 'helper', topic_slug: topic.slug, details: { helper } }
    }
    // StoryGennie Post (S10): occasion, who it's from, where and when it goes.
    const post = body.flavour === 'post' ? cleanPostAnswers(body.post) : null
    let deliverAt: Date | null = null
    if (body.flavour === 'post') {
      const occasion = post ? await getTopic(post.occasion, 'post') : null
      if (!post || !occasion) return NextResponse.json({ error: 'Please pick a moment.' }, { status: 400 })
      if (!post.from) return NextResponse.json({ error: 'Who is it from?' }, { status: 400 })
      if (!validEmail(post.recipient)) return NextResponse.json({ error: 'Please add the email it goes to.' }, { status: 400 })
      if (post.occasion === 'something-else' && !post.custom) return NextResponse.json({ error: 'What is the moment?' }, { status: 400 })
      deliverAt = zonedToUtc(post.date, post.time, post.timeZone)
      const problem = deliveryProblem(deliverAt)
      if (problem) return NextResponse.json({ error: problem }, { status: 400 })
      // The occasion's story world is ours; only the names are the family's.
      const theme = (await getTopicTemplate(occasion.slug))
        .replace(/\{\{from\}\}/g, post.from)
        .replace(/\{\{custom\}\}/g, post.custom)
      extra = { flavour: 'post', topic_slug: occasion.slug, theme: theme.slice(0, 400), details: { dedication: post.note } }
    }
    // Heritage edition (S11): language, grandparent word and two homes.
    const heritage = body.flavour === 'heritage' ? cleanHeritageAnswers(body.heritage) : null
    if (body.flavour === 'heritage') {
      if (!heritage) return NextResponse.json({ error: 'Please pick a family language.' }, { status: 400 })
      extra = { flavour: 'heritage', topic_slug: null, theme: heritage.moment || 'a day together', interests: heritage.together, details: { heritage } }
    }
    // S12: the region (switcher cookie or country) fixes the currency, the
    // spelling and setting, and the default art style for this book.
    const region = regionFromRequest(request)
    const artStyle = isArtStyle(body.artStyle) ? body.artStyle : REGIONS[region].defaultStyle
    const place = { region, currency: currencyFor(region, await getPrices()), artStyle }
    const orderId = await createDraftOrder(body, user.id, user.email, extra, place)
    if (!orderId) throw new Error('Could not create order')
    if (post && deliverAt) {
      const { error } = await getAdminClient().from('post_deliveries').insert({
        order_id: orderId,
        occasion: post.occasion,
        to_name: String(body.childName ?? '').trim().slice(0, 60),
        from_name: post.from,
        note: post.note,
        recipient: post.recipient,
        deliver_at: deliverAt.toISOString(),
        time_zone: post.timeZone,
      })
      if (error) throw new Error('Could not save the post')
    }

    const input = {
      childName: String(body.childName ?? '').slice(0, 60),
      age: String(body.age ?? ''),
      gender: String(body.gender ?? ''),
      interests: String(body.interests ?? '').slice(0, 300),
      theme: extra?.theme ?? String(body.theme ?? '').slice(0, 200),
      flavour: helper ? 'helper' : heritage ? 'heritage' : 'story',
      helper,
      heritage,
      region,
      artStyle,
    }
    const run = async () => paintPreview(orderId, input, photoPath ? await signedPhotoUrl(photoPath) : null)

    if (body.background === true) {
      after(run)
      return NextResponse.json({ orderId })
    }

    const preview = await run()
    if (!preview) throw new Error('Preview failed')
    return NextResponse.json({ success: true, orderId, ...preview })
  } catch (error) {
    console.error('Preview failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Could not make the preview. Please try again.' }, { status: 500 })
  }
}

async function getTopicTemplate(slug: string): Promise<string> {
  return (await getTopicForPrompt(slug, 'post'))?.prompt_template ?? ''
}
