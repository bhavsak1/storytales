// One way for every API route to know who is calling: the Supabase session
// from cookies (browser) or a Bearer access token (tests, server-to-server).
// Never read a user id from the request body.
import { NextResponse } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { createSupabaseServer } from '@/lib/supabase-server'
import { getAdminClient } from './admin'

export async function getRequestUser(request: Request): Promise<User | null> {
  const header = request.headers.get('authorization') || ''
  const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
  if (bearer) {
    const { data, error } = await getAdminClient().auth.getUser(bearer)
    return error ? null : data.user
  }
  const supabase = await createSupabaseServer()
  const { data, error } = await supabase.auth.getUser()
  return error ? null : data.user
}

export function unauthorized() {
  return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })
}

/** The caller's IP as Vercel reports it. Used only for rate limits (hashed). */
export function requestIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for') || ''
  return fwd.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown'
}
