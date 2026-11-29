'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { DEFAULT_REGION, REGIONS, REGION_COOKIE, REGION_LIST, isRegion, type RegionCode } from '@/lib/regions'

const EVENT = 'sg-region'

function readCookie(): RegionCode {
  const m = document.cookie.match(new RegExp(`(?:^|; )${REGION_COOKIE}=([^;]*)`))
  const v = m ? decodeURIComponent(m[1]) : null
  return isRegion(v) ? v : DEFAULT_REGION
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  return () => window.removeEventListener(EVENT, cb)
}

/** The visitor's region, from the cookie (set by proxy.ts on the first visit). */
export function useRegion(): RegionCode {
  return useSyncExternalStore(subscribe, readCookie, () => DEFAULT_REGION)
}

/** Like useRegion, but null until the browser has read the cookie (first render). */
export function useKnownRegion(): RegionCode | null {
  return useSyncExternalStore<RegionCode | null>(subscribe, readCookie, () => null)
}

/** Saves the region, then re-renders the page in its currency. */
export async function chooseRegion(region: RegionCode): Promise<boolean> {
  const res = await fetch('/api/region', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ region }),
  })
  window.dispatchEvent(new Event(EVENT))
  return res.ok
}

// "US · $" pill in the header (HerHome screen). Opens a short list.
export function RegionSwitcher({ dark = false }: { dark?: boolean }) {
  const current = useRegion()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const listId = useId()
  const wrap = useRef<HTMLDivElement>(null)
  const r = REGIONS[current]

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const pick = async (code: RegionCode) => {
    setOpen(false)
    if (code === current) return
    setBusy(true)
    if (await chooseRegion(code)) router.refresh()
    setBusy(false)
  }

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        disabled={busy}
        className={`min-h-11 px-3.5 rounded-full border-2 font-bold cursor-pointer bg-transparent ${
          dark ? 'border-paper text-paper' : 'border-ink text-ink'
        }`}
      >
        <span>{r.short} · {r.symbol}</span>
        <span className="sr-only">, region and currency: {r.name}, {r.currency}</span>
      </button>
      {open && (
        <ul
          id={listId}
          className="absolute right-0 top-full mt-2 z-40 m-0 p-1.5 list-none min-w-[220px] bg-paper-light border-2 border-ink rounded-[6px] shadow-[4px_4px_0_var(--color-ink)]"
        >
          {REGION_LIST.map((x) => (
            <li key={x.code}>
              <button
                type="button"
                onClick={() => pick(x.code)}
                aria-current={x.code === current ? 'true' : undefined}
                className={`w-full min-h-11 px-3 flex justify-between items-center gap-3 rounded-[4px] border-0 bg-transparent text-ink text-left cursor-pointer hover:bg-paper-dark ${
                  x.code === current ? 'font-bold' : 'font-normal'
                }`}
              >
                <span>{x.name}</span>
                <span className="text-muted">{x.symbol} {x.currency}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
