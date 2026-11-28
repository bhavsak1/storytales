// Full storybook generation for a paid order. Called only after the server has
// checked the owner and the payment (see claimForGeneration).
import { getAnthropic, getFal } from '@/lib/providers'
import { config } from '@/lib/config'
import {
  StoryPage,
  resolvePageCount,
  getIllustratedPages,
  extractSceneDescription,
  buildPrompt,
} from '@/lib/story-prompts'
import { getAdminClient } from '@/lib/server/admin'
import { signedPhotoUrl } from '@/lib/server/storage'
import type { OrderRow } from '@/lib/server/orders'

export function illustrationRequest(sceneDesc: string, photoUrl: string | null) {
  return {
    model: photoUrl ? 'wan/v2.6/image-to-image' : 'fal-ai/flux/schnell',
    opts: {
      input: photoUrl
        ? {
            prompt: `Children's storybook illustration, Traditional hand-painted watercolor and loose-ink narrative illustration on textured paper. Featuring loose brushwork and soft, bleeding color edges. Soft, pen-and-ink or soft graphite outlines with variable weight. The entire image has a vignette composition with rough, bleeding watercolor wash edges against a textured white paper background. Special attention to the bleeding edges where the color fields meet, making sure they look natural and not contained. No clean vector lines or tight boundaries.
                Main character: ${sceneDesc}.
                The child must look exactly like the reference avatar.
                Keep face, hair color, eye color and skin tone identical to avatar.
                Set in India with warm Indian cultural elements.
                Whimsical, cozy, professional children's book quality.
                No text, no borders.`,
            image_urls: [photoUrl],
            negative_prompt: 'inconsistent character, different face, text, watermark',
            num_images: 1,
          }
        : {
            prompt: `Children's storybook illustration, watercolor style,
                soft warm lighting, pastel colors. ${sceneDesc}.
                Set in India with warm Indian cultural elements.
                Whimsical, cozy, professional children's book quality.`,
            image_size: 'landscape_4_3',
            num_inference_steps: 4,
          },
    },
  }
}

export interface GeneratedBook {
  storyId: string
  story: { title: string; pages: StoryPage[] }
  illustrations: (string | null)[]
}

export async function generateStorybook(order: OrderRow): Promise<GeneratedBook> {
  const admin = getAdminClient()
  const d = order.details || {}
  const pageCount = resolvePageCount(d.storyLength || '', order.child_age)

  const { systemPrompt, userPrompt } = buildPrompt({
    childName: order.child_name,
    age: order.child_age,
    gender: d.gender || 'Keep it neutral',
    interests: order.interests,
    theme: order.theme,
    pageCount,
  })

  const message = await getAnthropic().messages.create({
    model: config.models.story,
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  })
  const rawText = message.content[0].type === 'text' ? message.content[0].text : ''
  const story = JSON.parse(rawText.replace(/```json/g, '').replace(/```/g, '').trim())

  const { data: savedStory, error: storyError } = await admin
    .from('stories')
    .insert({ order_id: order.id, title: story.title, pages_json: story.pages, status: 'complete' })
    .select('id')
    .single()
  if (storyError || !savedStory) throw new Error('Could not save story')

  const photoUrl = d.photoPath ? await signedPhotoUrl(d.photoPath) : null
  const fal = await getFal()
  const illustratedPages = getIllustratedPages(order.child_age, pageCount)
  const pagesToIllustrate: StoryPage[] = story.pages.filter(
    (page: StoryPage) =>
      extractSceneDescription(page.scene) !== null && illustratedPages.includes(page.page)
  )

  const results = await Promise.all(
    pagesToIllustrate.map((page) => {
      const req = illustrationRequest(extractSceneDescription(page.scene) ?? '', photoUrl)
      return fal.subscribe(req.model, req.opts)
    })
  )
  const urls = results.map((r) => r.data.images[0].url)

  const illustrations = story.pages.map((page: StoryPage) => {
    const i = pagesToIllustrate.findIndex((p) => p.page === page.page)
    return i !== -1 ? urls[i] : null
  })

  const { error: illError } = await admin.from('illustrations').insert(
    urls.map((url, i) => ({
      order_id: order.id,
      story_id: savedStory.id,
      page_number: pagesToIllustrate[i].page,
      image_url: url,
      prompt_used: extractSceneDescription(pagesToIllustrate[i].scene) ?? '',
      status: 'complete',
    }))
  )
  if (illError) throw new Error('Could not save illustrations')

  return { storyId: savedStory.id, story, illustrations }
}
