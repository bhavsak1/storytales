// Grandparent voice recordings (S11). Private bucket, server access only;
// the reader gets short-lived signed URLs.
import { getAdminClient } from './admin'

export const VOICE_BUCKET = 'voices'
export const VOICE_MAX_BYTES = 3 * 1024 * 1024
export const VOICE_TYPES: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
}

export async function saveVoice(order: { id: string; user_id: string }, page: number, type: string, data: Buffer, durationMs: number) {
  const ext = VOICE_TYPES[type]
  if (!ext) throw new Error('bad type')
  const path = `${order.user_id}/${order.id}/${page}.${ext}`
  const admin = getAdminClient()
  const { error } = await admin.storage.from(VOICE_BUCKET).upload(path, data, { contentType: type, upsert: true })
  if (error) throw new Error('upload failed')
  const { error: rowError } = await admin
    .from('voice_recordings')
    .upsert({ order_id: order.id, page, path, duration_ms: Math.max(0, Math.min(120000, Math.round(durationMs))) }, { onConflict: 'order_id,page' })
  if (rowError) throw new Error('save failed')
}

/** Page number → { url, durationMs } for every recorded page. */
export async function voicesFor(orderId: string, seconds = 60 * 60): Promise<Record<number, { url: string; durationMs: number }>> {
  const admin = getAdminClient()
  const { data } = await admin.from('voice_recordings').select('page, path, duration_ms').eq('order_id', orderId)
  const out: Record<number, { url: string; durationMs: number }> = {}
  for (const r of data ?? []) {
    const { data: signed } = await admin.storage.from(VOICE_BUCKET).createSignedUrl(r.path as string, seconds)
    if (signed?.signedUrl) out[r.page as number] = { url: signed.signedUrl, durationMs: r.duration_ms as number }
  }
  return out
}

export async function recordedPages(orderId: string): Promise<number[]> {
  const { data } = await getAdminClient().from('voice_recordings').select('page').eq('order_id', orderId)
  return (data ?? []).map((r) => r.page as number)
}
