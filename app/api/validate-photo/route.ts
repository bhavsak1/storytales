import { getAnthropic, getFal } from '@/lib/providers'
import { config } from '@/lib/config'
import { NextResponse } from 'next/server'
import { validateExternalUrl } from '@/lib/security'
import { getRequestUser, requestIp, unauthorized } from '@/lib/server/auth'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'
import { CostMeter } from '@/lib/server/costs'
import { hasPhotoConsent } from '@/lib/server/consent'
import { isAllowedImageType, signedPhotoUrl, uploadChildPhoto } from '@/lib/server/storage'

export const dynamic = 'force-dynamic'

const MAX_BYTES = 5 * 1024 * 1024

// Checks a child photo with Claude Vision, then stores it privately in
// child-photos/<user id>/ (deleted after 7 days). Returns the storage path the
// other routes accept, plus a short signed URL for showing it on screen.
export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()
    // A parent or guardian must agree before any child photo is uploaded.
    if (!(await hasPhotoConsent(user.id))) {
      return NextResponse.json({ valid: false, error: 'Please confirm you are the parent or guardian first.' }, { status: 403 })
    }
    if (!(await consumeLimit('photoCheck', [`user:${user.id}`, `ip:${requestIp(request)}`]))) return tooMany()

    const formData = await request.formData()
    const photo = formData.get('photo')
    if (!(photo instanceof File)) {
      return NextResponse.json({ valid: false, error: 'No photo provided' })
    }
    if (photo.size > MAX_BYTES || !isAllowedImageType(photo.type)) {
      return NextResponse.json({ valid: false, error: 'Please use a JPG, PNG or WebP photo under 5MB.' })
    }

    const photoBuffer = await photo.arrayBuffer()
    const base64Photo = Buffer.from(photoBuffer).toString('base64')
    const mediaType = photo.type as 'image/jpeg' | 'image/png' | 'image/webp'

    const validation = await getAnthropic().messages.create({
      model: config.models.vision,
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64Photo } },
          {
            type: 'text',
            text: `Look at this photo carefully.
            Return JSON only:
            {
              "is_valid": true or false,
              "is_child": true or false,
              "has_clear_face": true or false,
              "reason": "brief reason if invalid"
            }
            Set is_valid to true only if:
            - It shows a clear face of a child
            - The face is well lit and visible
            - It is not blurry
            Set is_valid to false if:
            - No child's face visible
            - Image is blurry or too dark
            - It's not a photo of a child`,
          },
        ],
      }],
    })

    const meter = new CostMeter('photo')
    meter.claude(config.models.vision, validation.usage)
    const validationText = validation.content[0].type === 'text' ? validation.content[0].text : ''
    const validationResult = JSON.parse(validationText.replace(/```json/g, '').replace(/```/g, '').trim())
    if (!validationResult.is_valid) {
      await meter.save(null)
      return NextResponse.json({
        valid: false,
        error: validationResult.reason || 'Please upload a clear photo of a child.',
      })
    }

    const originalPath = await uploadChildPhoto(user.id, 'photo', photoBuffer, photo.type)

    // Colouring books use the original photo (described by Claude later).
    const mode = new URL(request.url).searchParams.get('mode')
    if (mode === 'coloringbook') {
      await meter.save(null)
      return NextResponse.json({ valid: true, photoPath: originalPath, photoUrl: await signedPhotoUrl(originalPath) })
    }

    // Storybooks: turn the photo into a watercolour avatar. fal.ai reads the
    // photo through a short signed URL; nothing is uploaded to fal storage.
    const fal = await getFal()
    const avatarResult = await fal.subscribe('wan/v2.6/image-to-image', {
      input: {
        prompt: `Convert this child's photo into a beautiful children's storybook character illustration.
        Watercolor art style, soft warm colors, whimsical and magical feel.
        Keep the child's face features, hair color, eye color and skin tone very accurate.
        The character should look exactly like the child but in a storybook illustration style.
        White or transparent background. No text, no borders.
        Professional children's book character quality.`,
        image_urls: [await signedPhotoUrl(originalPath)],
        negative_prompt: 'realistic photo, photorealistic, blurry, dark, scary, adult, text, watermark',
        num_images: 1,
      },
    })

    meter.images('wan/v2.6/image-to-image', 1)
    await meter.save(null)
    const safeAvatarUrl = await validateExternalUrl(avatarResult.data.images[0].url)
    const avatarResponse = await fetch(safeAvatarUrl, { redirect: 'error' })
    if (!avatarResponse.ok) throw new Error('Avatar download failed')
    const avatarType = (avatarResponse.headers.get('content-type') || 'image/jpeg').split(';')[0]
    const avatarPath = await uploadChildPhoto(user.id, 'avatar', await avatarResponse.arrayBuffer(), avatarType)

    return NextResponse.json({ valid: true, photoPath: avatarPath, photoUrl: await signedPhotoUrl(avatarPath) })
  } catch (error) {
    console.error('Photo check failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ valid: false, error: 'Could not process photo. Please try again.' })
  }
}
