// StoryGennie Post (S10): what the parent fills in, and delivery times.
// Shared by the address form, /start, the APIs and the delivery job.

export const TIME_ZONES = [
  { id: 'Asia/Kolkata', label: 'India (IST)' },
  { id: 'Europe/London', label: 'UK' },
  { id: 'America/New_York', label: 'US East' },
  { id: 'America/Los_Angeles', label: 'US West' },
  { id: 'Asia/Dubai', label: 'UAE' },
  { id: 'Asia/Singapore', label: 'Singapore' },
  { id: 'Australia/Sydney', label: 'Sydney' },
] as const
export const DEFAULT_TZ = 'Asia/Kolkata'

export const TIME_PRESETS = [
  { label: '7 am', value: '07:00' },
  { label: 'Noon', value: '12:00' },
  { label: 'Bedtime', value: '19:30' },
] as const

/** A post must be at least this far ahead, so the book can be made first. */
export const MIN_LEAD_MINUTES = 5
/** And at most this far ahead. */
export const MAX_LEAD_DAYS = 365

export interface PostAnswers {
  occasion: string
  from: string
  note: string
  /** Parent's own moment, for "Something else". */
  custom: string
  recipient: string
  date: string // YYYY-MM-DD in timeZone
  time: string // HH:MM in timeZone
  timeZone: string
}

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/

function clip(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

export function validTimeZone(tz: string): boolean {
  return TIME_ZONES.some((z) => z.id === tz)
}

/** Cleans post answers from an untrusted source. Null if the occasion is bad. */
export function cleanPostAnswers(input: unknown): PostAnswers | null {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const occasion = clip(o.occasion, 60)
  if (!/^[a-z0-9-]{2,60}$/.test(occasion)) return null
  const tz = clip(o.timeZone, 60)
  const date = clip(o.date, 10)
  const time = clip(o.time, 5)
  return {
    occasion,
    from: clip(o.from, 40),
    note: clip(o.note, 300),
    custom: clip(o.custom, 120),
    recipient: clip(o.recipient, 200).toLowerCase(),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '',
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '',
    timeZone: validTimeZone(tz) ? tz : DEFAULT_TZ,
  }
}

export function validEmail(v: string): boolean {
  return EMAIL.test(v) && v.length <= 200
}

/** Minutes a zone is ahead of UTC at a given instant. */
function offsetMinutes(at: Date, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value])
  )
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second)
  return Math.round((asUtc - at.getTime()) / 60000)
}

/** "2026-11-30" + "07:00" in a time zone → the instant (UTC). Null if invalid. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date | null {
  const d = date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const t = time.match(/^(\d{2}):(\d{2})$/)
  if (!d || !t || !validTimeZone(timeZone)) return null
  if (+t[1] > 23 || +t[2] > 59 || +d[2] < 1 || +d[2] > 12 || +d[3] < 1 || +d[3] > 31) return null
  const naive = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2])
  // Two passes handle a daylight-saving change between the guess and the answer.
  let at = new Date(naive - offsetMinutes(new Date(naive), timeZone) * 60000)
  at = new Date(naive - offsetMinutes(at, timeZone) * 60000)
  return Number.isNaN(at.getTime()) ? null : at
}

/** The date and time parts of an instant in a zone (for editing). */
export function utcToZoned(at: Date, timeZone: string): { date: string; time: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(at)
      .map((x) => [x.type, x.value])
  )
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

/** "Sat 30 Nov, 7:00 am (India)" for screens and emails. */
export function formatDelivery(at: Date | string, timeZone: string): string {
  const d = typeof at === 'string' ? new Date(at) : at
  const zone = TIME_ZONES.find((z) => z.id === timeZone)?.label ?? timeZone
  const s = d.toLocaleString('en-IN', { timeZone, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
  return `${s} (${zone})`
}

/** Why a delivery time can't be used, or '' if it is fine. */
export function deliveryProblem(at: Date | null, now = new Date()): string {
  if (!at) return 'Pick a date and time.'
  if (at.getTime() < now.getTime() + (MIN_LEAD_MINUTES - 0.5) * 60000) return `Pick a time at least ${MIN_LEAD_MINUTES} minutes from now.`
  if (at.getTime() > now.getTime() + MAX_LEAD_DAYS * 86400000) return 'Pick a date within a year.'
  return ''
}
