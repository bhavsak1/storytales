import { readFileSync } from 'fs'
import { describe, expect, it } from 'vitest'

// WCAG AA contrast for the token pairs the v2 components use for text.
const css = readFileSync('app/globals.css', 'utf8')
const token = (name: string) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6})`))
  if (!m) throw new Error(`missing token ${name}`)
  return m[1]
}
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(token(a)), lum(token(b))].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe('text contrast (AA, 4.5:1)', () => {
  const pairs: [string, string][] = [
    ['ink', 'paper'],
    ['ink', 'paper-dark'],
    ['ink', 'paper-light'],
    ['muted', 'paper'],
    ['muted', 'paper-dark'],
    ['muted-warm', 'paper'],
    ['muted-warm', 'paper-dark'],
    ['paper', 'ink'],
    ['turmeric', 'ink'],
    ['on-vermilion', 'vermilion-strong'],
    ['vermilion-strong', 'paper'],
    ['green-strong', 'paper'],
    ['paper', 'green-strong'],
    ['paper', 'plum'],
    ['ink', 'turmeric'],
  ]
  for (const [fg, bg] of pairs) {
    it(`${fg} on ${bg}`, () => expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5))
  }
})

describe('large text only (AA large, 3:1)', () => {
  it('brand vermilion blanks on paper', () => expect(ratio('vermilion', 'paper')).toBeGreaterThanOrEqual(3))
})
