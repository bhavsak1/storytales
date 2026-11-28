// StoryGennie Post (S10): deliveries. A post is made like any book; this
// file schedules it, lets the parent edit or cancel it until it is sent, and
// sends it. Every edit bumps `version`, and a send only happens for the
// current version, so the latest edit always wins.
import { after } from 'next/server'
import { config } from '@/lib/config'
import { inngest } from '@/lib/inngest'
import { channelFor } from '@/lib/delivery'
import { getAdminClient } from './admin'
import { getStoryForOrder } from './books'
import { signLink, FAMILY_LINK_DAYS } from './preview-link'
import { getTopic } from './topics'
import { isInlineJobs } from '@/lib/jobs/queue'

export const POST_DELIVER = 'post/deliver'

export interface PostRow {
  id: string
  order_id: string
  occasion: string
  to_name: string
  from_name: string
  note: string
  channel: string
  recipient: string
  deliver_at: string
  time_zone: string
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'cancelled' | 'failed'
  version: number
  sent_at: string | null
}

const COLS = 'id, order_id, occasion, to_name, from_name, note, channel, recipient, deliver_at, time_zone, status, version, sent_at'

export async function getPostForOrder(orderId: string): Promise<PostRow | null> {
  const { data } = await getAdminClient().from('post_deliveries').select(COLS).eq('order_id', orderId).maybeSingle()
  return (data as PostRow | null) ?? null
}

/** Starts the wait for a delivery (Inngest), or a timer in local dev. */
async function enqueue(post: Pick<PostRow, 'id' | 'version' | 'deliver_at'>) {
  if (isInlineJobs()) {
    // Local dev and tests only: a timer in this process, capped at 30 min.
    // Tests drive delivery with /api/dev/post-tick instead.
    const wait = new Date(post.deliver_at).getTime() - Date.now()
    if (wait <= 30 * 60000 && process.env.POST_INLINE_TIMER !== '0') {
      after(() => new Promise<void>((done) => setTimeout(() => deliverPost(post.id, post.version).finally(done), Math.max(0, wait))))
    }
    return
  }
  await inngest.send({
    id: `post-deliver-${post.id}-${post.version}`,
    name: POST_DELIVER,
    data: { deliveryId: post.id, version: post.version, deliverAt: post.deliver_at },
  })
}

/** After payment: the post is sealed and waits for its time. */
export async function schedulePost(orderId: string): Promise<void> {
  const { data } = await getAdminClient()
    .from('post_deliveries')
    .update({ status: 'scheduled', updated_at: new Date().toISOString() })
    .eq('order_id', orderId)
    .eq('status', 'draft')
    .select('id, version, deliver_at')
  for (const p of data ?? []) await enqueue(p as PostRow)
}

export type PostPatch = Partial<Pick<PostRow, 'to_name' | 'from_name' | 'note' | 'recipient' | 'deliver_at' | 'time_zone'>>

/** Edits a post that hasn't been sent. Returns the new row, or null. */
export async function updatePost(post: PostRow, patch: PostPatch): Promise<PostRow | null> {
  const { data } = await getAdminClient()
    .from('post_deliveries')
    .update({ ...patch, version: post.version + 1, updated_at: new Date().toISOString() })
    .eq('id', post.id)
    .eq('version', post.version)
    .in('status', ['draft', 'scheduled'])
    .select(COLS)
    .maybeSingle()
  const row = (data as PostRow | null) ?? null
  if (row?.status === 'scheduled') await enqueue(row)
  return row
}

export async function cancelPost(post: PostRow): Promise<boolean> {
  const { data } = await getAdminClient()
    .from('post_deliveries')
    .update({ status: 'cancelled', version: post.version + 1, updated_at: new Date().toISOString() })
    .eq('id', post.id)
    .in('status', ['draft', 'scheduled'])
    .select('id')
  return !!data?.length
}

export type DeliverResult = 'sent' | 'skipped' | 'wait' | 'failed'

/**
 * Sends one post if it is due, still scheduled, and this is its current
 * version. 'wait' means the book isn't ready yet (the job tries again).
 */
export async function deliverPost(deliveryId: string, version: number, now = new Date()): Promise<DeliverResult> {
  const admin = getAdminClient()
  const { data: claimed } = await admin
    .from('post_deliveries')
    .update({ status: 'sending', updated_at: now.toISOString() })
    .eq('id', deliveryId)
    .eq('version', version)
    .eq('status', 'scheduled')
    .lte('deliver_at', now.toISOString())
    .select(COLS)
    .maybeSingle()
  const post = claimed as PostRow | null
  if (!post) return 'skipped'

  const { data: order } = await admin.from('orders').select('id, status').eq('id', post.order_id).single()
  const story = order?.status === 'ready' ? await getStoryForOrder(post.order_id) : null
  if (!story) {
    await admin.from('post_deliveries').update({ status: 'scheduled' }).eq('id', post.id).eq('status', 'sending')
    return 'wait'
  }

  const occasion = (await getTopic(post.occasion, 'post'))?.title ?? 'A story'
  const token = signLink('read', post.order_id, new Date(now.getTime() + FAMILY_LINK_DAYS * 86400000))
  try {
    await channelFor(post.channel).send({
      to: post.recipient,
      toName: post.to_name,
      fromName: post.from_name,
      occasion,
      note: post.note,
      title: story.title,
      link: `${config.appUrl}/post/open/${post.order_id}?t=${token}`,
    })
    await admin.from('post_deliveries').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', post.id)
    return 'sent'
  } catch (e) {
    console.error('Post delivery failed:', e instanceof Error ? e.message : 'unknown')
    await admin.from('post_deliveries').update({ status: 'failed' }).eq('id', post.id)
    return 'failed'
  }
}

/** Every scheduled post that is due (dev tick, and a safety net). */
export async function deliverDuePosts(now = new Date()): Promise<Record<string, DeliverResult>> {
  const { data } = await getAdminClient()
    .from('post_deliveries')
    .select('id, version')
    .eq('status', 'scheduled')
    .lte('deliver_at', now.toISOString())
    .limit(50)
  const out: Record<string, DeliverResult> = {}
  for (const p of data ?? []) out[p.id] = await deliverPost(p.id, p.version, now)
  return out
}

export interface PostSummary {
  toName: string
  fromName: string
  recipient: string
  note: string
  occasion: string
  status: PostRow['status']
  deliverAt: string
  timeZone: string
  when: string
}

/** What screens show about a post (owner only: it includes the recipient). */
export async function postSummary(orderId: string): Promise<PostSummary | null> {
  const p = await getPostForOrder(orderId)
  if (!p) return null
  const { formatDelivery } = await import('@/lib/post')
  return {
    toName: p.to_name,
    fromName: p.from_name,
    recipient: p.recipient,
    note: p.note,
    occasion: p.occasion,
    status: p.status,
    deliverAt: p.deliver_at,
    timeZone: p.time_zone,
    when: formatDelivery(p.deliver_at, p.time_zone),
  }
}
