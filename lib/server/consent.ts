// Parent/guardian consent for a child's photo (CLAUDE.md rule 5). Recorded
// with a time and the version of the wording shown, before any upload.
import type { PrivacyLaw } from '@/lib/regions'
import { getAdminClient } from './admin'

/** Bump when the consent wording on the photo sheet changes (S12: per-law wording). */
export const PHOTO_CONSENT_VERSION = '2026-11-29'
/** A consent covers uploads made within this window. */
export const CONSENT_HOURS = 24

export async function recordPhotoConsent(userId: string, law: PrivacyLaw = 'DPDP'): Promise<boolean> {
  const { error } = await getAdminClient()
    .from('photo_consents')
    .insert({ user_id: userId, policy_version: PHOTO_CONSENT_VERSION, law })
  return !error
}

export async function hasPhotoConsent(userId: string, now = new Date()): Promise<boolean> {
  const since = new Date(now.getTime() - CONSENT_HOURS * 60 * 60 * 1000).toISOString()
  const { data } = await getAdminClient()
    .from('photo_consents')
    .select('id')
    .eq('user_id', userId)
    .gte('consented_at', since)
    .limit(1)
  return (data?.length ?? 0) > 0
}
