// Writes a story with Claude for any flavour. The flavour picks the prompt:
// the main storybook prompt, or a Helper topic's template (S9).
import { config } from '@/lib/config'
import { getAnthropic } from '@/lib/providers'
import { buildPrompt, type StoryPage } from '@/lib/story-prompts'
import { buildHelperPrompt } from '@/lib/helper-prompts'
import { HELPER_PAGES, missingFamilyWords, type HelperAnswers } from '@/lib/helpers'
import { getTopicForPrompt } from '@/lib/server/topics'
import { buildHeritagePrompt } from '@/lib/heritage-prompts'
import type { HeritageAnswers } from '@/lib/heritage'
import { getGlossary } from '@/lib/server/glossary'
import type { CostMeter } from '@/lib/server/costs'
import { regionStoryNote, type RegionCode } from '@/lib/regions'
import { parseStoryJson } from './parse'

export interface StoryRequest {
  flavour: string
  childName: string
  age: string
  gender: string
  interests: string
  theme: string
  helper?: HelperAnswers | null
  heritage?: HeritageAnswers | null
  /** S12: spelling and setting. India (or missing) leaves the prompt as it was. */
  region?: RegionCode
}

export function isHelper(r: Pick<StoryRequest, 'flavour' | 'helper'>): r is { flavour: 'helper'; helper: HelperAnswers } {
  return r.flavour === 'helper' && !!r.helper
}

/** How many pages the whole book has. */
export function bookPageCount(r: Pick<StoryRequest, 'flavour' | 'helper'>, fallback: number): number {
  return isHelper(r) ? HELPER_PAGES : fallback
}

/**
 * Writes `pageCount` pages. A full Helper book is checked for the family's
 * words; if the model left them out it gets one more try with a reminder.
 */
export async function writeStory(
  r: StoryRequest,
  pageCount: number,
  opts: { maxTokens: number; meter: CostMeter; extra?: string; checkWords?: boolean }
): Promise<{ title: string; pages: StoryPage[] }> {
  const ask = async (missing?: string[]) => {
    let prompt: { systemPrompt: string; userPrompt: string }
    if (r.flavour === 'heritage' && r.heritage) {
      prompt = buildHeritagePrompt({
        childName: r.childName,
        age: r.age || '4-5 years',
        gender: r.gender || 'Keep it neutral',
        answers: r.heritage,
        glossary: await getGlossary(r.heritage.lang),
        pageCount,
      })
    } else if (isHelper(r)) {
      const topic = await getTopicForPrompt(r.helper.topic)
      if (!topic) throw new Error('Unknown helper topic')
      prompt = buildHelperPrompt({
        template: topic.prompt_template,
        topicTitle: topic.title,
        childName: r.childName,
        age: r.age || '4-5 years',
        gender: r.gender || 'Keep it neutral',
        answers: r.helper,
        pageCount,
        missing,
      })
    } else {
      prompt = buildPrompt({
        childName: r.childName,
        age: r.age || '4-5 years',
        gender: r.gender || 'Keep it neutral',
        interests: r.interests,
        theme: r.theme,
        pageCount,
      })
    }
    const message = await getAnthropic().messages.create({
      model: config.models.story,
      max_tokens: r.flavour === 'heritage' ? Math.max(opts.maxTokens, 8192) : opts.maxTokens,
      system: prompt.systemPrompt + regionStoryNote(r.region ?? 'in', r.flavour),
      messages: [{ role: 'user', content: prompt.userPrompt + (opts.extra ?? '') }],
    })
    opts.meter.claude(config.models.story, message.usage)
    return parseStoryJson(message.content[0].type === 'text' ? message.content[0].text : '')
  }

  const story = await ask()
  if (!opts.checkWords || !isHelper(r)) return story
  const missing = missingFamilyWords(story.pages, r.helper)
  if (!missing.length) return story
  const retry = await ask(missing)
  return missingFamilyWords(retry.pages, r.helper).length <= missing.length ? retry : story
}
