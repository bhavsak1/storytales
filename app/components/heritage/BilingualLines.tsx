import type { HeritageLang, HeritageMode } from '@/lib/heritage'

// One bilingual page's words (S11): family-language script, how to say it in
// English letters, and English. `mode` picks Both / language only / English.
// `reading` lights up one word of the line being read aloud.

export const SCRIPT_CLASS: Record<HeritageLang, string> = {
  hi: 'font-devanagari',
  gu: 'font-gujarati',
  ta: 'font-tamil',
}

export type ReadingLine = 'script' | 'text'

function Words({ line, active }: { line: string; active: number }) {
  return (
    <>
      {line.split(/\s+/).filter(Boolean).map((w, k) => (
        <span key={k}>
          <span className={k === active ? 'bg-vermilion-wash rounded-[3px]' : ''} data-reading={k === active ? 'true' : undefined}>
            {w}
          </span>{' '}
        </span>
      ))}
    </>
  )
}

export function BilingualLines({
  lang,
  mode,
  script,
  translit,
  text,
  reading,
  size = 'lg',
}: {
  lang: HeritageLang
  mode: HeritageMode
  script: string
  translit: string
  text: string
  reading?: { line: ReadingLine; word: number } | null
  size?: 'md' | 'lg'
}) {
  const big = size === 'lg' ? 'text-[24px] md:text-[30px]' : 'text-[22px]'
  return (
    <div className="flex flex-col gap-2">
      {mode !== 'en' && (
        <p lang={lang} data-line="script" className={`m-0 ${SCRIPT_CLASS[lang]} ${big} leading-[1.6]`}>
          <Words line={script} active={reading?.line === 'script' ? reading.word : -1} />
        </p>
      )}
      {mode === 'both' && (
        <p data-line="translit" className="m-0 italic text-[16px] text-muted-warm">
          {translit}
        </p>
      )}
      {mode !== 'lang' && (
        <p lang="en" data-line="text" className={`m-0 font-serif ${mode === 'en' ? big : 'text-[19px]'} leading-[1.5]`}>
          <Words line={text} active={reading?.line === 'text' ? reading.word : -1} />
        </p>
      )}
    </div>
  )
}
