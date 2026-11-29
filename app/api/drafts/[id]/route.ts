import { NextResponse } from 'next/server'
import { cleanDraft } from '@/lib/drafts'
import { getAdminClient } from '@/lib/server/admin'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Returns a saved draft to the browser that holds its id.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { data: row } = await getAdminClient().from('drafts').select('data').eq('id', id).maybeSingle()
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ draft: cleanDraft(row.data) })
}
