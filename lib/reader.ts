// Reader helpers (S8).

/** Splits text into words with their character offsets (for highlighting). */
export function wordsOf(text: string): { word: string; start: number }[] {
  const out: { word: string; start: number }[] = []
  const re = /\S+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push({ word: m[0], start: m.index })
  return out
}
