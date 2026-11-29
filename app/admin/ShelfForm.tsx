'use client'

import { useActionState } from 'react'
import { shelveBook } from './actions'

type Option = { id: string; label: string }

// Put a real, finished book on the home-page shelf (S13).
export function ShelfForm({ books }: { books: Option[] }) {
  const [message, action, pending] = useActionState(shelveBook, '')
  return (
    <form action={action} className="grid gap-3 md:grid-cols-[2fr_2fr_1fr_1fr_auto] items-end bg-white rounded-xl p-4 border border-amber-200">
      <label className="flex flex-col gap-1 text-sm">
        Book
        <select name="orderId" required className="border border-amber-300 rounded p-2">
          <option value="">Pick a finished book</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Spine title
        <input name="title" required maxLength={60} className="border border-amber-300 rounded p-2" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Colour
        <select name="tone" className="border border-amber-300 rounded p-2">
          {['ink', 'vermilion', 'green', 'turmeric', 'plum'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Script
        <select name="lang" className="border border-amber-300 rounded p-2">
          <option value="">English</option>
          <option value="hi">Hindi</option>
          <option value="gu">Gujarati</option>
          <option value="ta">Tamil</option>
        </select>
      </label>
      <input type="hidden" name="sort" value="0" />
      <button type="submit" disabled={pending} className="min-h-10 px-4 rounded bg-amber-900 text-white font-bold">
        Put on shelf
      </button>
      <label className="md:col-span-5 flex gap-2 items-start text-sm">
        <input type="checkbox" name="permission" value="yes" required className="mt-1" />
        The parent said yes to showing this book (with the child&apos;s name and pictures) to anyone on the home page.
      </label>
      <p role="status" className="md:col-span-5 m-0 text-sm font-bold min-h-5">{message}</p>
    </form>
  )
}
