import { getAdminClient } from './admin'
import { parseOrderInput } from './order-input'
import type { OrderPreview } from './orders'
import type { HelperAnswers } from '@/lib/helpers'

/** Saves a free preview as a `previewed` order, so checkout can reuse it. */
export async function savePreviewOrder(
  body: Record<string, unknown>,
  userId: string,
  userEmail: string | undefined,
  preview: OrderPreview
): Promise<string | null> {
  const input = await parseOrderInput(body, userId, userEmail)
  const { data, error } = await getAdminClient()
    .from('orders')
    .insert({
      ...input,
      status: 'previewed',
      previewed_at: new Date().toISOString(),
      payment_status: 'pending',
      preview,
    })
    .select('id')
    .single()
  if (error || !data) return null
  return data.id as string
}

/** Creates the draft order a storybook preview is painted into. */
export async function createDraftOrder(
  body: Record<string, unknown>,
  userId: string,
  userEmail: string | undefined,
  helper: HelperAnswers | null = null
): Promise<string | null> {
  const input = await parseOrderInput({ ...body, bookType: 'storybook' }, userId, userEmail)
  const flavour = helper
    ? { flavour: 'helper', topic_slug: helper.topic, details: { ...input.details, helper }, interests: input.interests || helper.topic }
    : {}
  const { data, error } = await getAdminClient()
    .from('orders')
    .insert({ ...input, ...flavour, status: 'draft', payment_status: 'pending', preview_progress: { stage: 'writing', done: 0, total: 2 } })
    .select('id')
    .single()
  if (error || !data) return null
  return data.id as string
}
