import type { ReactNode } from 'react'

const tones = {
  vermilion: 'bg-vermilion-strong outline-vermilion-strong text-on-vermilion',
  turmeric: 'bg-turmeric outline-turmeric text-ink',
  green: 'bg-green-strong outline-green-strong text-paper',
  plum: 'bg-plum outline-plum text-paper',
} as const

// A postage stamp: perforated (dotted) edge with a solid outline.
export function Stamp({
  tone = 'vermilion',
  children,
  className = '',
  size = 'md',
}: {
  tone?: keyof typeof tones
  children?: ReactNode
  className?: string
  size?: 'sm' | 'md'
}) {
  const dims = size === 'sm' ? 'w-[30px] h-9 border-2' : 'w-16 h-[78px] border-4'
  return (
    <span
      className={`inline-flex items-center justify-center text-center text-[11px] font-bold border-dotted border-paper outline-2 outline outline-offset-0 box-border ${dims} ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
