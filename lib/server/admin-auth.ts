import type { User } from '@supabase/supabase-js'

/** Owner-only pages: the signed-in email must be listed in ADMIN_EMAILS. */
export function isAdmin(user: User | null): boolean {
  const allowed = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return !!user?.email && !!user.email_confirmed_at && allowed.includes(user.email.toLowerCase())
}
