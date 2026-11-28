// The free 2-page preview: write the first pages with Claude, paint them with
// fal.ai, and keep the order's preview_progress up to date so the painting
// screen can show real progress.
import { config } from '@/lib/config'
import { getAnthropic, getFal } from '@/lib/providers'
import { buildPrompt, extractSceneDescription, type StoryPage } from '@/lib/story-prompts'
import { getAdminClient } from '@/lib/server/admin'
import { CostMeter } from '@/lib/server/costs'
import { transition, type OrderPreview } from '@/lib/server/orders'
import { illustrationRequest } from './storybook'

export const PREVIEW_PAGES = 2
export const PREVIEW_HOURS = 24

export type PreviewStage = 'writing' | 'painting' | 'ready' | 'failed'
export interface PreviewProgress {
  stage: PreviewStage
  done: number
  total: number
  /** What is being painted now, for "now: the golden wings…". */
  now?: string
}

export interface PreviewInput {
  childName: string
  age: string
  gender: string
  interests: string
  theme: string
}

async function setProgress(orderId: string, progress: PreviewProgress) {
  await getAdminClient().from('orders').update({ preview_progress: progress }).eq('id', orderId)
}

/** Parses Claude's JSON, closing a response that was cut off mid-way. */
export function parseStoryJson(raw: string): { title: string; pages: StoryPage[] } {
  const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    let repaired = cleaned
    const cut = Math.max(repaired.lastIndexOf('},'), repaired.lastIndexOf('}]'))
    if (cut > 0) repaired = repaired.substring(0, cut + 1)
    const count = (re: RegExp) => (repaired.match(re) || []).length
    repaired += ']'.repeat(Math.max(0, count(/\[/g) - count(/]/g)))
    repaired += '}'.repeat(Math.max(0, count(/{/g) - count(/}/g)))
    try {
      return JSON.parse(repaired)
    } catch {
      throw new Error('Could not parse story response')
    }
  }
}

/** A short phrase for the painting screen, from a page's text. */
export function nowLabel(text: string): string {
  const words = text.replace(/[“”"]/g, '').split(/\s+/).filter(Boolean).slice(0, 4).join(' ')
  return words ? `${words.toLowerCase().replace(/[.,!?;:]+$/, '')}…` : 'the first page…'
}

/**
 * Writes and paints the preview for a draft order, then marks it previewed.
 * Progress is saved after each step. Returns the preview, or null on failure
 * (the order stays a draft with stage "failed", so it can never be paid by
 * mistake).
 */
export async function paintPreview(
  orderId: string,
  input: PreviewInput,
  photoUrl: string | null,
  meter = new CostMeter('preview')
): Promise<OrderPreview | null> {
  try {
    await setProgress(orderId, { stage: 'writing', done: 0, total: PREVIEW_PAGES })
    const { systemPrompt, userPrompt } = buildPrompt({
      childName: input.childName,
      age: input.age || '4-5 years',
      gender: input.gender || 'Keep it neutral',
      interests: input.interests,
      theme: input.theme,
      pageCount: PREVIEW_PAGES,
    })
    const message = await getAnthropic().messages.create({
      model: config.models.story,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })
    meter.claude(config.models.story, message.usage)
    const story = parseStoryJson(message.content[0].type === 'text' ? message.content[0].text : '')
    const pages = story.pages.slice(0, PREVIEW_PAGES)

    const fal = await getFal()
    const toPaint = pages.filter((p) => extractSceneDescription(p.scene) !== null)
    const illustrations: (string | null)[] = pages.map(() => null)
    let done = 0
    await setProgress(orderId, { stage: 'painting', done, total: toPaint.length, now: nowLabel(toPaint[0]?.text ?? '') })
    // One page at a time, so the progress bar moves for real.
    for (const page of toPaint) {
      const req = illustrationRequest(extractSceneDescription(page.scene) ?? '', photoUrl)
      const result = (await fal.subscribe(req.model, req.opts)) as { data: { images: { url: string }[] } }
      illustrations[pages.indexOf(page)] = result.data.images[0].url
      done += 1
      const next = toPaint[done]
      await setProgress(orderId, { stage: 'painting', done, total: toPaint.length, now: next ? nowLabel(next.text) : undefined })
    }
    meter.images(photoUrl ? 'wan/v2.6/image-to-image' : 'fal-ai/flux/schnell', done)

    const preview: OrderPreview = { title: story.title, pages, illustrations }
    await transition(orderId, ['draft'], 'previewed', {
      preview,
      preview_progress: { stage: 'ready', done, total: toPaint.length },
    })
    return preview
  } catch (e) {
    console.error('Preview failed:', e instanceof Error ? e.message : 'unknown')
    await setProgress(orderId, { stage: 'failed', done: 0, total: PREVIEW_PAGES })
    return null
  } finally {
    await meter.save(orderId)
  }
}

/** When a preview stops being viewable: 24 hours after it was painted. */
export function previewExpiresAt(previewedAt: string | null): Date | null {
  return previewedAt ? new Date(new Date(previewedAt).getTime() + PREVIEW_HOURS * 60 * 60 * 1000) : null
}
