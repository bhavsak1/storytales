// Reader helpers (S8).

/** Splits text into words with their character offsets (for highlighting). */
export function wordsOf(text: string): { word: string; start: number }[] {
  const out: { word: string; start: number }[] = []
  const re = /\S+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push({ word: m[0], start: m.index })
  return out
}

/** A short line from the page for a page without a picture: its first sentence. */
export function pullQuote(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, ' ').replace(/["“”]/g, '').trim()
  const first = clean.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? clean
  if (first.length <= max) return first
  const cut = first.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 40 ? cut.lastIndexOf(' ') : max).replace(/[,;:—-]+$/, '')}…`
}

