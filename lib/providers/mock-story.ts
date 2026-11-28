// Builds believable fake Claude replies from the prompt the app sent, so the
// real parsing code runs unchanged in tests.

type Block = { type: string; text?: string }
type Msg = { role: string; content: string | Block[] }
export type CreateParams = { system?: string; messages: Msg[]; [k: string]: unknown }

function promptText(params: CreateParams): string {
  const parts: string[] = []
  if (params.system) parts.push(params.system)
  for (const m of params.messages) {
    if (typeof m.content === 'string') parts.push(m.content)
    else for (const b of m.content) if (b.type === 'text' && b.text) parts.push(b.text)
  }
  return parts.join('\n')
}

function hasImage(params: CreateParams): boolean {
  return params.messages.some(
    (m) => Array.isArray(m.content) && m.content.some((b) => b.type === 'image')
  )
}

function childName(text: string): string {
  const tag = text.match(/<child_name>([^<]+)<\/child_name>/)
  if (tag) return tag[1].trim()
  const named = text.match(/named\s+([A-Z][a-z]+)/)
  return named ? named[1] : 'Meera'
}

const WORDS = ['Apple', 'Ball', 'Cat', 'Drum', 'Elephant', 'Fish', 'Goat', 'Hat']

/** Helper prompts (S9) tag the family's words; the mock story uses them. */
function familyTags(text: string): { word?: string; comfort?: string } {
  return {
    word: text.match(/<family_word>([^<]+)<\/family_word>/)?.[1]?.trim(),
    comfort: text.match(/<comfort>([^<]+)<\/comfort>/)?.[1]?.trim(),
  }
}

function fillLine(line: string, n: number, name: string, fam: { word?: string; comfort?: string } = {}): Record<string, unknown> {
  const page: Record<string, unknown> = { page: n }
  const textOnly = line.includes('text only page')
  page.text = fam.word
    ? `${name} said "${fam.word}" on page ${n}${fam.comfort ? ` and held ${fam.comfort} close` : ''}. Step by step, it went well.`
    : `${name} smiled on page ${n} and found a little surprise.`
  if (/"scene":\s*\{/.test(line)) {
    page.scene = textOnly
      ? 'text only page — no illustration'
      : {
          description: `${name} in a sunny Indian courtyard, page ${n}, warm colours`,
          speech_bubble: { speaker: name, line: 'Look at this!' },
        }
  } else {
    page.scene = textOnly
      ? 'text only page — no illustration'
      : `${name} in a sunny Indian courtyard, page ${n}, warm colours`
  }
  for (const key of ['letter', 'number', 'word']) {
    if (line.includes(`"${key}"`)) {
      page[key] =
        key === 'letter' ? String.fromCharCode(64 + n) : key === 'number' ? n : WORDS[(n - 1) % WORDS.length]
    }
  }
  return page
}

export function mockClaudeText(params: CreateParams): string {
  const text = promptText(params)
  const name = childName(text)
  const fam = familyTags(text)

  if (hasImage(params)) {
    if (text.includes('is_valid')) {
      return JSON.stringify({ is_valid: true, is_child: true, has_clear_face: true, reason: '' })
    }
    return `${name} has short black hair, warm brown skin, big bright eyes and wears a yellow kurta.`
  }

  if (!text.includes('"pages"')) {
    return `${name} is a cheerful child with a big smile, playing in a garden full of flowers.`
  }

  const lines = text.split('\n').filter((l) => /\{\s*"page"/.test(l))
  const total = text.match(/\((\d+) pages total/)
  let pages: Record<string, unknown>[]
  if (total && lines.length > 0) {
    pages = Array.from({ length: Number(total[1]) }, (_, i) => fillLine(lines[0], i + 1, name, fam))
  } else if (lines.length > 0) {
    pages = lines.map((l, i) => {
      const num = l.match(/"page":\s*(\d+)/)
      return fillLine(l, num ? Number(num[1]) : i + 1, name, fam)
    })
  } else {
    pages = [fillLine('', 1, name), fillLine('', 2, name)]
  }
  return JSON.stringify({ title: `${name} and the Mock Adventure`, pages })
}
