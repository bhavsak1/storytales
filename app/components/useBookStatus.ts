'use client'

import { useEffect } from 'react'

export interface ReadyBook<P> {
  story: { title: string; pages: P[] }
  illustrations: (string | null)[]
  pdfUrl: string | null
}

/**
 * Polls the order's status while the book is being made. The book is made on
 * the server, so the parent can close the page; this only shows progress.
 */
export function useBookStatus<P>(
  orderId: string | null,
  active: boolean,
  onReady: (book: ReadyBook<P>) => void,
  onFailed: () => void
) {
  useEffect(() => {
    if (!orderId || !active) return
    let stopped = false
    const tick = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}/status`, { cache: 'no-store' })
        if (res.ok) {
          const data = await res.json()
          if (data.status === 'ready' && data.story) {
            stopped = true
            onReady(data)
            return
          }
          if (data.status === 'failed') {
            stopped = true
            onFailed()
            return
          }
        }
      } catch {
        // network blip: keep polling
      }
      if (!stopped) timer = setTimeout(tick, 3000)
    }
    let timer = setTimeout(tick, 1500)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, active])
}

export async function retryBook(orderId: string): Promise<boolean> {
  const res = await fetch(`/api/orders/${orderId}/retry`, { method: 'POST' })
  return res.ok
}
