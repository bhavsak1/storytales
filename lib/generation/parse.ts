import type { StoryPage } from '@/lib/story-prompts'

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
