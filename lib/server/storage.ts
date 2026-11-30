// Private storage helpers. Child photos live in `child-photos/<user id>/...`
// and are deleted after 7 days. PDFs live in the private `storybooks` bucket.
import { getAdminClient } from './admin'

export const PHOTO_BUCKET = 'child-photos'
export const BOOK_BUCKET = 'storybooks'
export const PHOTO_URL_SECONDS = 60 * 60   // long enough for fal.ai to fetch it
export const PDF_URL_SECONDS = 60 * 10
export const PHOTO_MAX_AGE_DAYS = 7

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export function isAllowedImageType(type: string): boolean {
  return type in EXT
}

/** True only for a photo path inside this user's own folder. */
export function isOwnPhotoPath(userId: string, path: unknown): path is string {
  return (
    typeof path === 'string' &&
    path.startsWith(`${userId}/`) &&
    !path.includes('..') &&
    /^[0-9a-f-]+\/[\w.-]+$/i.test(path)
  )
}

export async function uploadChildPhoto(
  userId: string,
  kind: 'photo' | 'avatar',
  body: ArrayBuffer,
  contentType: string
): Promise<string> {
  const type = isAllowedImageType(contentType) ? contentType : 'image/jpeg'
  const path = `${userId}/${Date.now()}-${kind}.${EXT[type]}`
  const { error } = await getAdminClient()
    .storage.from(PHOTO_BUCKET)
    .upload(path, body, { contentType: type, upsert: false })
  if (error) throw new Error('Could not save photo')
  return path
}

export async function signedPhotoUrl(path: string, seconds = PHOTO_URL_SECONDS): Promise<string> {
  const { data, error } = await getAdminClient()
    .storage.from(PHOTO_BUCKET)
    .createSignedUrl(path, seconds)
  if (error || !data) throw new Error('Could not sign photo URL')
  return data.signedUrl
}

export async function downloadChildPhoto(path: string): Promise<{ base64: string; type: string }> {
  const { data, error } = await getAdminClient().storage.from(PHOTO_BUCKET).download(path)
  if (error || !data) throw new Error('Could not read photo')
  const buf = Buffer.from(await data.arrayBuffer())
  return { base64: buf.toString('base64'), type: data.type || 'image/jpeg' }
}

export async function uploadPdf(path: string, pdf: Buffer): Promise<void> {
  const { error } = await getAdminClient()
    .storage.from(BOOK_BUCKET)
    .upload(path, pdf, { contentType: 'application/pdf', upsert: true })
  if (error) throw new Error('Could not save PDF')
}

/** Never throws: a leftover old copy must not fail a download. */
export async function removePdf(path: string): Promise<void> {
  const { error } = await getAdminClient().storage.from(BOOK_BUCKET).remove([path])
  if (error) console.error('Old PDF remove failed:', error.message)
}

export async function signedPdfUrl(path: string, seconds = PDF_URL_SECONDS): Promise<string> {
  const { data, error } = await getAdminClient()
    .storage.from(BOOK_BUCKET)
    .createSignedUrl(path, seconds)
  if (error || !data) throw new Error('Could not sign PDF URL')
  return data.signedUrl
}

/**
 * Deletes child photos and avatars older than PHOTO_MAX_AGE_DAYS. Covers the
 * private bucket and the legacy photos/ and avatars/ folders in `storybooks`.
 * Returns how many files were removed.
 */
export async function deleteOldChildPhotos(now = new Date()): Promise<number> {
  const admin = getAdminClient()
  const cutoff = now.getTime() - PHOTO_MAX_AGE_DAYS * 24 * 60 * 60 * 1000
  const old = (f: { created_at?: string | null }) =>
    !!f.created_at && new Date(f.created_at).getTime() < cutoff

  async function sweep(bucket: string, folder: string): Promise<number> {
    let removed = 0
    // Re-list from the start each round: removed files drop out of the listing.
    for (;;) {
      const { data, error } = await admin.storage.from(bucket).list(folder, { limit: 1000 })
      if (error || !data) return removed
      const doomed = data.filter((f) => f.id && old(f)).map((f) => (folder ? `${folder}/${f.name}` : f.name))
      if (doomed.length === 0) return removed
      const { error: rmError } = await admin.storage.from(bucket).remove(doomed)
      if (rmError) return removed
      removed += doomed.length
      if (data.length < 1000) return removed
    }
  }

  let total = 0
  // child-photos: one folder per user
  const { data: users } = await admin.storage.from(PHOTO_BUCKET).list('', { limit: 1000 })
  for (const u of users ?? []) {
    if (!u.id) total += await sweep(PHOTO_BUCKET, u.name)
  }
  total += await sweep(BOOK_BUCKET, 'photos')
  total += await sweep(BOOK_BUCKET, 'avatars')
  return total
}
