import { getAdminClient } from './admin'
import { parseOrderInput } from './order-input'
import type { OrderPreview } from './orders'
import type { ArtStyle, Currency, RegionCode } from '@/lib/regions'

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

/** What a flavour adds to the draft order (Helper answers, Post occasion…). */
export interface FlavourFields {
  flavour: 'helper' | 'post' | 'heritage'
  topic_slug: string | null
  theme?: string
  interests?: string
  details?: Record<string, unknown>
}

/** Where the book is for (S12): region, the currency it's charged in, and its art style. */
export interface OrderPlace {
  region: RegionCode
  currency: Currency
  artStyle: ArtStyle
}

/** Creates the draft order a storybook preview is painted into. */
export async function createDraftOrder(
  body: Record<string, unknown>,
  userId: string,
  userEmail: string | undefined,
  extra: FlavourFields | null = null,
  place: OrderPlace = { region: 'in', currency: 'INR', artStyle: 'soft-watercolour' }
): Promise<string | null> {
  const input = await parseOrderInput({ ...body, bookType: 'storybook' }, userId, userEmail, place.currency)
  const flavour = extra
    ? {
        flavour: extra.flavour,
        topic_slug: extra.topic_slug,
        theme: extra.theme ?? input.theme,
        interests: extra.interests || input.interests || extra.topic_slug || '',
        details: { ...input.details, ...extra.details },
      }
    : {}
  const { data, error } = await getAdminClient()
    .from('orders')
    .insert({ ...input, ...flavour, region: place.region, art_style: place.artStyle, status: 'draft', payment_status: 'pending', preview_progress: { stage: 'writing', done: 0, total: 2 } })
    .select('id')
    .single()
  if (error || !data) return null
  return data.id as string
}
