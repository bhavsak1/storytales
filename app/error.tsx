'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { reportClientError } from '@/lib/report-client-error'

// Shown when a page breaks (S13). The error is reported, scrubbed, to the owner.
export default function Error({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => reportClientError(error), [error])
  return (
    <div className="v2 min-h-screen bg-paper text-ink font-sans flex items-center justify-center px-4">
      <div id="main" className="max-w-[480px] flex flex-col gap-4 text-center">
        <h1 className="m-0 font-serif text-[32px]">A page got stuck</h1>
        <p className="m-0">Sorry about that. We&apos;ve been told. Your books and drafts are safe.</p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button
            type="button"
            onClick={() => unstable_retry()}
            className="min-h-12 px-5 rounded-[4px] bg-ink text-paper border-0 font-bold cursor-pointer"
          >
            Try again
          </button>
          <Link href="/" className="min-h-12 px-5 inline-flex items-center rounded-[4px] border-2 border-ink text-ink no-underline font-bold">
            Go home
          </Link>
        </div>
      </div>
    </div>
  )
}
