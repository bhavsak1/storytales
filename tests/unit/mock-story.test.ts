import { describe, expect, it } from 'vitest'
import { mockClaudeText } from '@/lib/providers/mock-story'
import { buildPrompt, resolvePageCount, getIllustratedPages, extractSceneDescription } from '@/lib/story-prompts'

const ages = ['2-3 years', '4-5 years', '6-7 years', '8-10 years']

describe('mock Claude story replies', () => {
  for (const age of ages) {
    it(`returns parseable JSON with the right pages for ${age}`, () => {
      const pageCount = resolvePageCount('6', age)
      const { systemPrompt, userPrompt } = buildPrompt({
        childName: 'Meera', age, gender: 'Girl', interests: 'elephants', theme: 'floating islands', pageCount,
      })
      const text = mockClaudeText({ system: systemPrompt, messages: [{ role: 'user', content: userPrompt }] })
      const story = JSON.parse(text)
      expect(story.title).toContain('Meera')
      expect(story.pages).toHaveLength(pageCount)
      const illustrated = getIllustratedPages(age, pageCount)
      for (const p of story.pages) {
        const hasScene = extractSceneDescription(p.scene) !== null
        expect(hasScene).toBe(illustrated.includes(p.page))
      }
    })
  }

  it('says a photo is valid when asked to validate one', () => {
    const text = mockClaudeText({
      messages: [{ role: 'user', content: [{ type: 'image' }, { type: 'text', text: 'Return JSON only: { "is_valid": true }' }] }],
    })
    expect(JSON.parse(text).is_valid).toBe(true)
  })

  it('fills learning-book pages with letters', () => {
    const prompt = `Return this exact JSON:\n{\n  "title": "x",\n  "pages": [\n    { "page": 1, "letter": "A", "word": "...", "text": "...", "scene": "..." },\n    ... (26 pages total, one per letter)\n  ]\n}`
    const story = JSON.parse(mockClaudeText({ messages: [{ role: 'user', content: prompt }] }))
    expect(story.pages).toHaveLength(26)
    expect(story.pages[25].letter).toBe('Z')
  })
})
