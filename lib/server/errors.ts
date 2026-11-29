// Error monitoring (S13) without a paid service: every server or browser
// error is logged (Vercel keeps the logs), saved for /admin, and the owner
// gets at most one email per route per hour. Nothing personal is kept:
// messages are scrubbed of emails, ids, URLs and long numbers, and routes are
// the route pattern (/read/[orderId]) or a path with ids replaced.
import { getEmail } from '@/lib/providers'
import { getAdminClient } from './admin'

export type ErrorSource = 'server' | 'browser'
export const ERROR_DAYS = 30
const ALERT_MINUTES = 60

/** Removes anything that could identify a family. */
export function scrub(text: string, max = 300): string {
  return String(text ?? '')
    .replace(/https?:\/\/\S+/gi, '[url]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[id]')
    .replace(/\b(?:order|pay)_[A-Za-z0-9]+/g, '[id]')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token]')
    .replace(/\b\d{6,}\b/g, '[n]')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** A route to group by: ids and query strings removed. */
export function routeOf(path: string): string {
  const p = String(path ?? '/').split('?')[0].split('#')[0]
  return scrub(p, 120) || '/'
}

export interface ErrorReport {
  source: ErrorSource
  route: string
  message: string
  digest?: string | null
}

export async function reportError(r: ErrorReport): Promise<void> {
  const row = {
    source: r.source,
    route: routeOf(r.route),
    message: scrub(r.message) || 'Unknown error',
    digest: r.digest ? scrub(r.digest, 40) : null,
  }
  // One structured line for the Vercel logs.
  console.error(JSON.stringify({ event: 'app_error', ...row }))
  try {
    const db = getAdminClient()
    const since = new Date(Date.now() - ALERT_MINUTES * 60_000).toISOString()
    const { data: recent } = await db
      .from('error_events')
      .select('id')
      .eq('route', row.route)
      .eq('alerted', true)
      .gte('created_at', since)
      .limit(1)
    const to = process.env.OWNER_ALERT_EMAIL
    const alert = !!to && !recent?.length
    await db.from('error_events').insert({ ...row, alerted: alert })
    if (alert) {
      await getEmail().emails.send({
        from: 'StoryGennie <onboarding@resend.dev>',
        to: to!,
        subject: `Site error on ${row.route}`,
        html: `<p>A ${row.source} error happened on <code>${row.route}</code>.</p><p>${row.message}</p><p>More on /admin. You won't get another email for this page for an hour.</p>`,
      })
    }
  } catch {
    // Monitoring must never break the page that failed.
  }
}

export async function deleteOldErrors(now = new Date()): Promise<number> {
  const before = new Date(now.getTime() - ERROR_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const { data } = await getAdminClient().from('error_events').delete().lt('created_at', before).select('id')
  return data?.length ?? 0
}
