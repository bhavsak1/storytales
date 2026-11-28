import { after, NextResponse } from 'next/server'
import { getRequestUser, requestIp, unauthorized } from '@/lib/server/auth'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'
import { createDraftOrder } from '@/lib/server/preview'
import { isOwnPhotoPath, signedPhotoUrl } from '@/lib/server/storage'
import { paintPreview } from '@/lib/generation/preview'
import { cleanHelperAnswers } from '@/lib/helpers'
import { getTopic } from '@/lib/server/topics'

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
    // Helper books (S9): the topic must be a live one; answers are cleaned.
    let helper = body.flavour === 'helper' ? cleanHelperAnswers(body.helper) : null
    if (body.flavour === 'helper') {
      const topic = helper ? await getTopic(helper.topic) : null
      if (!topic) return NextResponse.json({ error: 'Please pick a topic.' }, { status: 400 })
      helper = { ...helper!, topic: topic.slug }
    }
    const orderId = await createDraftOrder(body, user.id, user.email, helper)
    if (!orderId) throw new Error('Could not create order')

    const input = {
      childName: String(body.childName ?? '').slice(0, 60),
      age: String(body.age ?? ''),
      gender: String(body.gender ?? ''),
      interests: String(body.interests ?? '').slice(0, 300),
      theme: String(body.theme ?? '').slice(0, 200),
      flavour: helper ? 'helper' : 'story',
      helper,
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
