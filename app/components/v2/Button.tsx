import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

type Variant = 'ink' | 'vermilion' | 'outline'
type Size = 'md' | 'lg'

// Printed-book buttons: 4px corners and a solid offset shadow (design.md).
// Ink buttons cast a vermilion shadow; vermilion buttons cast an ink shadow.
const variants: Record<Variant, string> = {
  ink: 'bg-ink text-paper shadow-[5px_5px_0_var(--color-vermilion)]',
  vermilion: 'bg-vermilion-strong text-on-vermilion shadow-[5px_5px_0_var(--color-ink)]',
  outline: 'bg-transparent text-ink border-2 border-ink',
}

const sizes: Record<Size, string> = {
  md: 'min-h-12 px-5 text-[17px]',
  lg: 'min-h-14 px-8 text-[22px]',
}

export function buttonClass(variant: Variant = 'ink', size: Size = 'md', extra = '') {
  return [
    'inline-flex items-center justify-center gap-3 rounded-[4px] font-serif no-underline',
    'transition-transform active:translate-x-[2px] active:translate-y-[2px] hover:-translate-y-px',
    variants[variant],
    sizes[size],
    extra,
  ].join(' ')
}

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode }

export function Button({ variant, size, className, children, ...rest }: Common & ComponentProps<'button'>) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  )
}

export function ButtonLink({ variant, size, className, children, ...rest }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  )
}
