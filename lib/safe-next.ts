/** Only same-site paths, so a `next` link can't send people to another site. */
export function safeNext(next: string | null | undefined, fallback = '/create'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback
  return next
}
