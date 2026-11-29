'use client'

import { useState } from 'react'

// "Send to family": makes a read-only link (90 days) and opens the phone's
// share sheet, or WhatsApp on a computer. The link is shown too, to copy.
export function FamilyButton({ orderId, childName, dark = false }: { orderId: string; childName: string; dark?: boolean }) {
  const [link, setLink] = useState('')
  const [note, setNote] = useState('')

  const send = async () => {
    setNote('')
    const res = await fetch(`/api/orders/${orderId}/family-link`, { method: 'POST' })
    const json = await res.json().catch(() => ({}))
    if (!res.ok || !json.url) return setNote('Could not make the link. Please try again.')
    setLink(json.url)
    const text = `${childName}'s storybook: ${json.url}`
    if (navigator.share) {
      try {
        await navigator.share({ title: `${childName}'s storybook`, text, url: json.url })
        return
      } catch {
        // Cancelled or not allowed: fall back to WhatsApp / copy below.
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <>
      <button
        type="button"
        onClick={send}
        className={`flex-1 min-h-12 px-4 rounded-[4px] border-2 font-bold cursor-pointer bg-transparent ${
          dark ? 'border-paper/50 text-paper' : 'border-ink text-ink'
        }`}
      >
        Send to family
      </button>
      {(link || note) && (
        <p className="m-0 w-full text-sm break-all" role="status">
          {note || (
            <>
              Family link (works for 90 days): <a href={link} className={dark ? 'text-paper' : ''}>{link}</a>
            </>
          )}
        </p>
      )}
    </>
  )
}
