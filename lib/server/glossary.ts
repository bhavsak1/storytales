// Heritage glossaries (S11), public data read with the anon key.
import { createClient } from '@supabase/supabase-js'
import type { GlossaryWord, HeritageLang } from '@/lib/heritage'

export async function getGlossary(lang: HeritageLang): Promise<GlossaryWord[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return []
  try {
    const { data, error } = await createClient(url, key, { auth: { persistSession: false } })
      .from('glossaries')
      .select('word, translit, english')
      .eq('lang', lang)
      .order('sort')
    return error ? [] : ((data ?? []) as GlossaryWord[])
  } catch {
    return []
  }
}
