'use client'

import type { ComponentProps } from 'react'

// A blank in the story sentence: red text on a dashed underline. The label is
// for screen readers; the sentence around it is the visual label.
export function FillBlank({
  label,
  id,
  width,
  className = '',
  ...rest
}: { label: string; id: string; width?: string } & Omit<ComponentProps<'input'>, 'id'>) {
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        className={`font-[inherit] text-vermilion bg-transparent border-0 border-b-[3px] border-dashed border-vermilion px-1 outline-none focus:border-solid focus:bg-vermilion-wash ${className}`}
        style={width ? { width } : undefined}
        {...rest}
      />
    </>
  )
}

/** A blank that opens a word picker instead of taking typing. */
export function BlankButton({ className = '', ...rest }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={`font-[inherit] text-vermilion bg-transparent border-0 border-b-[3px] border-dashed border-vermilion px-1 cursor-pointer focus:border-solid focus:bg-vermilion-wash ${className}`}
      {...rest}
    />
  )
}
