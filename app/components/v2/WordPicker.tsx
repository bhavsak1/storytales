'use client'

// Pill buttons for "loves" and "places". Each word is a toggle button
// (aria-pressed), so it works with keyboard and screen readers.
export function WordPicker({
  label,
  words,
  selected,
  onChange,
  max = 1,
}: {
  label: string
  words: string[]
  selected: string[]
  onChange: (next: string[]) => void
  max?: number
}) {
  const toggle = (w: string) => {
    if (selected.includes(w)) return onChange(selected.filter((s) => s !== w))
    if (max === 1) return onChange([w])
    if (selected.length < max) onChange([...selected, w])
  }
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2.5">
      {words.map((w) => {
        const on = selected.includes(w)
        return (
          <button
            key={w}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(w)}
            className={`min-h-11 px-4 rounded-full border-2 border-ink font-sans text-base font-bold cursor-pointer ${
              on ? 'bg-ink text-paper' : 'bg-transparent text-ink hover:bg-paper-dark'
            }`}
          >
            {w}
          </button>
        )
      })}
    </div>
  )
}
