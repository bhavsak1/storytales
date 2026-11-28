import { getAnthropic, getFal } from '@/lib/providers'
import { config } from '@/lib/config'
import { getRequestUser, requestIp, unauthorized } from '@/lib/server/auth'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'
import { savePreviewOrder } from '@/lib/server/preview'
import { CostMeter } from '@/lib/server/costs'
import { isOwnPhotoPath, signedPhotoUrl } from '@/lib/server/storage'
import { illustrationRequest } from '@/lib/generation/storybook'
import { NextResponse } from 'next/server'
import {
  StoryPage,
  extractSceneDescription,
  buildPrompt,
} from '@/lib/story-prompts'


export async function POST(request: Request) {
  try {
    const user = await getRequestUser(request)
    if (!user) return unauthorized()
    if (!(await consumeLimit('preview', [`user:${user.id}`, `ip:${requestIp(request)}`]))) return tooMany()

    const body = await request.json()
    const meter = new CostMeter('preview')
    const { childName, age, interests, theme, gender, photoPath } = body
    const photoUrl = isOwnPhotoPath(user.id, photoPath) ? await signedPhotoUrl(photoPath) : null

    // ── Use the EXACT same prompt builder as full generation, just with 2 pages ──
    const { systemPrompt, userPrompt } = buildPrompt({
      childName,
      age: age || '4-5 years',
      gender: gender || 'Keep it neutral',
      interests,
      theme,
      pageCount: 2,
    })

    // ── Generate story with Claude (same model as full generation) ──
    const message = await getAnthropic().messages.create({
      model: config.models.story,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    meter.claude(config.models.story, message.usage)
    const rawText = message.content[0].type === 'text' ? message.content[0].text : ''
    const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim()

    // Robust JSON parsing — handle truncated responses
    let story: { title: string; pages: StoryPage[] }
    try {
      story = JSON.parse(cleaned)
    } catch {
      // Try to close the JSON structure if it was truncated
      let repaired = cleaned
      // Count open/close braces and brackets to close any unclosed ones
      const openBraces = (repaired.match(/{/g) || []).length
      const closeBraces = (repaired.match(/}/g) || []).length
      const openBrackets = (repaired.match(/\[/g) || []).length
      const closeBrackets = (repaired.match(/]/g) || []).length

      // If we're inside a string value, close it
      // Find the last complete page object and truncate there
      const lastCompletePageEnd = repaired.lastIndexOf('},')
      const lastCompletePageEnd2 = repaired.lastIndexOf('}]')
      const cutPoint = Math.max(lastCompletePageEnd, lastCompletePageEnd2)

      if (cutPoint > 0) {
        repaired = repaired.substring(0, cutPoint + 1)
        // Close remaining brackets and braces
        const newOpenBrackets = (repaired.match(/\[/g) || []).length
        const newCloseBrackets = (repaired.match(/]/g) || []).length
        const newOpenBraces = (repaired.match(/{/g) || []).length
        const newCloseBraces = (repaired.match(/}/g) || []).length
        repaired += ']'.repeat(Math.max(0, newOpenBrackets - newCloseBrackets))
        repaired += '}'.repeat(Math.max(0, newOpenBraces - newCloseBraces))
      } else {
        // Fallback: just try to close everything
        repaired += '"'.repeat(openBraces % 2) // close any open string
        repaired += ']'.repeat(Math.max(0, openBrackets - closeBrackets))
        repaired += '}'.repeat(Math.max(0, openBraces - closeBraces))
      }

      try {
        story = JSON.parse(repaired)
      } catch (e2) {
        throw new Error('Could not parse story response. Please try again.')
      }
    }

    // ── Generate illustrations (same approach as full generation) ──
    const fal = await getFal()

    const pagesToIllustrate = story.pages.filter((page: StoryPage) => {
      const sceneDesc = extractSceneDescription(page.scene)
      return sceneDesc !== null
    })

    const imagePromises = pagesToIllustrate.map((page: StoryPage) => {
      const req = illustrationRequest(extractSceneDescription(page.scene) ?? '', photoUrl)
      return fal.subscribe(req.model, req.opts)
    })

    const imageResults = await Promise.all(imagePromises)
    const illustrationUrls = imageResults.map(
      (r: { data: { images: { url: string }[] } }) => r.data.images[0].url
    )

    // Build illustrations array matching page indices
    const illustrations = story.pages.map((page: StoryPage) => {
      const pageIndex = pagesToIllustrate.findIndex(
        (p: StoryPage) => p.page === page.page
      )
      return pageIndex !== -1 ? illustrationUrls[pageIndex] : null
    })

    meter.images(photoUrl ? 'wan/v2.6/image-to-image' : 'fal-ai/flux/schnell', illustrationUrls.length)
    const orderId = await savePreviewOrder({ ...body, bookType: 'storybook' }, user.id, user.email, {
      title: story.title,
      pages: story.pages,
      illustrations,
    })
    await meter.save(orderId)

    return NextResponse.json({
      success: true,
      orderId,
      title: story.title,
      pages: story.pages,
      illustrations,
    })
  } catch (error) {
    console.error('Preview failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Could not make the preview. Please try again.' }, { status: 500 })
  }
}
