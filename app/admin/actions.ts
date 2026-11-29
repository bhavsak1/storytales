'use server'

import { revalidatePath } from 'next/cache'
import { createSupabaseServer } from '@/lib/supabase-server'
import { isAdmin } from '@/lib/server/admin-auth'
import { addToShowcase, removeFromShowcase } from '@/lib/server/showcase'

// Owner-only shelf changes (S13). Every action checks the owner again.
async function assertAdmin() {
  const supabase = await createSupabaseServer()
  const { data } = await supabase.auth.getUser()
  if (!isAdmin(data.user)) throw new Error('Not allowed')
}

export async function shelveBook(_prev: string, form: FormData): Promise<string> {
  await assertAdmin()
  const res = await addToShowcase({
    orderId: form.get('orderId'),
    title: form.get('title'),
    tone: form.get('tone'),
    lang: form.get('lang'),
    sort: form.get('sort'),
    permission: form.get('permission') === 'yes',
  })
  if (!res.ok) return res.error
  revalidatePath('/')
  revalidatePath('/admin')
  return 'On the shelf.'
}

export async function unshelveBook(form: FormData): Promise<void> {
  await assertAdmin()
  await removeFromShowcase(form.get('id'))
  revalidatePath('/')
  revalidatePath('/admin')
}
