import { NextResponse } from 'next/server'
import { cleanDraft } from '@/lib/drafts'
import { getAdminClient } from '@/lib/server/admin'
import { getRequestUser, requestIp } from '@/lib/server/auth'
import { consumeLimit, tooMany } from '@/lib/server/rate-limit'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Saves the home-page sentence. No login needed: a new draft gets a random
// id that only this browser keeps. Sending that id back updates the draft.
// A signed-in parent's draft is linked to them (from the session, never the body).
export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 })
  }
  if (!(await consumeLimit('draft', [`ip:${requestIp(request)}`]))) return tooMany()

  const data = cleanDraft(body.draft)
  const user = await getRequestUser(request)
  const admin = getAdminClient()
  const id = typeof body.id === 'string' && UUID.test(body.id) ? body.id : null

  if (id) {
    const patch: Record<string, unknown> = { data, updated_at: new Date().toISOString() }
    if (user) patch.user_id = user.id
    const { data: rows, error } = await admin.from('drafts').update(patch).eq('id', id).select('id')
    if (error) return NextResponse.json({ error: 'Could not save' }, { status: 500 })
    if (rows && rows.length) return NextResponse.json({ id })
    // Unknown or expired id: fall through and start a new draft.
  }

  const { data: row, error } = await admin
    .from('drafts')
    .insert({ data, user_id: user?.id ?? null })
    .select('id')
    .single()
  if (error || !row) return NextResponse.json({ error: 'Could not save' }, { status: 500 })
  return NextResponse.json({ id: row.id })
}
