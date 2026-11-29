import type { Instrumentation } from 'next'

// S13 error monitoring: every server error the framework catches is reported
// (scrubbed, see lib/server/errors.ts). Grouped by route pattern, never by
// the real path, so order ids stay out of the record.
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { reportError } = await import('@/lib/server/errors')
  const e = err as { message?: string; digest?: string }
  await reportError({
    source: 'server',
    route: context.routePath || request.path,
    message: e.message || 'Server error',
    digest: e.digest ?? null,
  })
}
