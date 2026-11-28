import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
export const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
export const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export const PARENT = 'parent@test.local'
export const OTHER = 'other@test.local'

export function serviceClient(): SupabaseClient {
  return createClient(url, serviceKey, { auth: { persistSession: false } })
}

/** Signs in a seeded test parent. Returns their client, id and Bearer headers. */
export async function signIn(email: string) {
  const client = createClient(url, anonKey, { auth: { persistSession: false } })
  const { data, error } = await client.auth.signInWithPassword({ email, password: 'test-password-123' })
  if (error || !data.session) throw new Error(`sign-in failed for ${email}`)
  return {
    client,
    userId: data.user!.id,
    headers: { authorization: `Bearer ${data.session.access_token}` },
  }
}

/** Clears today's rate-limit counters so tests start fresh. */
export async function resetRateLimits() {
  await serviceClient().from('rate_limits').delete().neq('bucket', '')
}

/**
 * Signs in the way the browser does (@supabase/ssr cookies) and returns the
 * cookies, so server components that read the cookie session can be tested.
 */
export async function sessionCookies(email: string) {
  const { createServerClient } = await import('@supabase/ssr')
  const jar = new Map<string, string>()
  const client = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => (value ? jar.set(name, value) : jar.delete(name))),
    },
  })
  const { error } = await client.auth.signInWithPassword({ email, password: 'test-password-123' })
  if (error) throw new Error(`sign-in failed for ${email}`)
  return [...jar].map(([name, value]) => ({ name, value, domain: 'localhost', path: '/' }))
}
