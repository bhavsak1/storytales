'use client'

import { useSyncExternalStore } from 'react'
import { SpineShelf, type Spine } from '@/app/components/v2'
import { DRAFT_EVENT, readLocalDraft } from '@/lib/drafts'

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener(DRAFT_EVENT, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(DRAFT_EVENT, cb)
  }
}
function readName(): string {
  return readLocalDraft()?.name ?? ''
}

// The showcase shelf, with an empty slot named after the child in the draft.
export function HomeShelf({ books }: { books: Spine[] }) {
  const name = useSyncExternalStore(subscribe, readName, () => '')
  return <SpineShelf books={books} placeholderName={name || 'your child'} />
}
