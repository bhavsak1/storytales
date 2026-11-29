'use client'

import { useSyncExternalStore } from 'react'

const KEY = 'sg-story-lang'
const EVENT = 'sg-story-lang'
type Lang = 'en' | 'hi'

function read(): Lang {
  try {
    return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

/** The parent's chosen story language (browser only; read by the S6 form). */
export function useStoryLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => 'en')
}

// EN · हिंदी toggle in the header.
export function LanguageToggle({ dark = false }: { dark?: boolean }) {
  const lang = useStoryLang()
  const flip = () => {
    try {
      localStorage.setItem(KEY, lang === 'en' ? 'hi' : 'en')
    } catch {}
    window.dispatchEvent(new Event(EVENT))
  }
  return (
    <button
      type="button"
      onClick={flip}
      className={`min-h-11 px-3.5 rounded-full border-2 font-bold cursor-pointer bg-transparent ${
        dark ? 'border-paper text-paper' : 'border-ink text-ink'
      }`}
    >
      <span className={lang === 'en' ? 'underline decoration-2 underline-offset-4' : ''}>EN</span>
      <span aria-hidden="true"> · </span>
      <span lang="hi" className={`font-devanagari ${lang === 'hi' ? 'underline decoration-2 underline-offset-4' : ''}`}>
        हिंदी
      </span>
      <span className="sr-only">, story language: {lang === 'en' ? 'English' : 'Hindi'}</span>
    </button>
  )
}
