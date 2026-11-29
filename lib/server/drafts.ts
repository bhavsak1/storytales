import { getAdminClient } from './admin'

export const DRAFT_DAYS = 30

/** Deletes home-page drafts not touched for 30 days. Returns how many went. */
export async function deleteOldDrafts(now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - DRAFT_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await getAdminClient().from('drafts').delete().lt('updated_at', cutoff).select('id')
  if (error) throw new Error('Draft cleanup failed')
  return data?.length ?? 0
}
