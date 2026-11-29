'use client'

import { useEffect } from 'react'
import { reportClientError } from '@/lib/report-client-error'

// Last resort when the root layout itself fails (S13). Plain styles: the
// site's CSS may not have loaded.
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => reportClientError(error), [error])
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#F4EDE1', color: '#1E2A5A' }}>
        <title>Something went wrong · StoryGennie</title>
        <main style={{ maxWidth: 480, margin: '20vh auto', padding: '0 16px', textAlign: 'center' }}>
          <h1>Something went wrong</h1>
          <p>Sorry about that. We&apos;ve been told. Your books are safe.</p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            style={{ minHeight: 48, padding: '0 20px', borderRadius: 4, border: 0, background: '#1E2A5A', color: '#F4EDE1', fontWeight: 700, cursor: 'pointer' }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
