// Flavour topics (S9). Public pages read the public columns with the anon key
// (like prices), so they build without the service-role key. The prompt
// template is read only by the server, with the service role.
import { createClient } from '@supabase/supabase-js'
import type { PublicTopic } from '@/lib/helpers'
import { getAdminClient } from './admin'

const PUBLIC = 'slug, title, age_min, age_max, tagline, ask_phrase, summary, questions, extras, sort'

export interface TopicWithTemplate extends PublicTopic {
  prompt_template: string
}

/** Active topics of a flavour, in display order. [] if Supabase isn't set up. */
export async function getTopics(flavour = 'helper'): Promise<PublicTopic[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return []
  try {
    const { data, error } = await createClient(url, key, { auth: { persistSession: false } })
      .from('topics')
      .select(PUBLIC)
      .eq('flavour', flavour)
      .eq('active', true)
      .order('sort')
    return error ? [] : ((data ?? []) as PublicTopic[])
  } catch {
    return []
  }
}

export async function getTopic(slug: string, flavour = 'helper'): Promise<PublicTopic | null> {
  return (await getTopics(flavour)).find((t) => t.slug === slug) ?? null
}

/** The topic with its prompt template, for generation. Server only. */
export async function getTopicForPrompt(slug: string | null | undefined, flavour = 'helper'): Promise<TopicWithTemplate | null> {
  if (!slug) return null
  const { data } = await getAdminClient()
    .from('topics')
    .select(`${PUBLIC}, prompt_template`)
    .eq('flavour', flavour)
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle()
  return (data as TopicWithTemplate | null) ?? null
}
