import Link from 'next/link'

export interface Spine {
  title: string
  href: string
  tone: 'ink' | 'vermilion' | 'green' | 'turmeric' | 'plum'
  height?: number
  width?: number
  lang?: string
}

const tones: Record<Spine['tone'], string> = {
  ink: 'bg-ink text-paper',
  vermilion: 'bg-vermilion-strong text-on-vermilion',
  green: 'bg-green-strong text-paper',
  turmeric: 'bg-turmeric text-ink',
  plum: 'bg-plum text-paper',
}

// A wooden shelf of book spines (data-driven). Hover or focus pulls a book up.
export function SpineShelf({ books, placeholderName }: { books: Spine[]; placeholderName?: string }) {
  return (
    <div className="flex items-end gap-2 overflow-x-auto px-7 pt-10 border-b-[18px] border-wood">
      {books.map((b) => (
        <Link
          key={b.title}
          href={b.href}
          lang={b.lang}
          style={{ width: b.width ?? 60, height: b.height ?? 280 }}
          className={`flex-none rounded-t-[3px] [writing-mode:vertical-rl] flex items-center justify-center font-serif text-[17px] no-underline transition-transform hover:-translate-y-[18px] focus-visible:-translate-y-[18px] ${tones[b.tone]}`}
        >
          {b.title}
        </Link>
      ))}
      {placeholderName && (
        <div className="flex-none w-[210px] h-[280px] ml-6 bg-paper border-2 border-dashed border-wood rounded-t-[3px] flex flex-col items-center justify-center gap-2 text-center p-4">
          <span className="font-hand text-[22px] text-muted-warm">this space is for</span>
          <span className="font-serif text-[26px] text-vermilion-strong">{placeholderName}</span>
        </div>
      )}
    </div>
  )
}
