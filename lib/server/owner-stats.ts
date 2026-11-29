// The owner's /admin numbers (S13): a database funnel, recent errors and the
// books that can go on the shelf. No child or parent details.
import { getAdminClient } from './admin'
import { listShowcase } from './showcase'

export async function getOwnerStats(now = new Date()) {
  const db = getAdminClient()
  const since30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const since24 = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
  // S13 funnel from the database (GA has the home and checkout steps too).
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0
  const storybooks = () => db.from('orders').select('id', { count: 'exact', head: true }).eq('book_type', 'storybook').gte('created_at', since30)
  const [started, painted, paid30, errors24, { data: latestErrors }, shelf, { data: shelvable }] = await Promise.all([
    count(storybooks()),
    count(storybooks().not('previewed_at', 'is', null)),
    count(storybooks().eq('payment_status', 'paid')),
    count(db.from('error_events').select('id', { count: 'exact', head: true }).gte('created_at', since24)),
    db.from('error_events').select('created_at, source, route, message').order('created_at', { ascending: false }).limit(20),
    listShowcase(),
    db
      .from('orders')
      .select('id, created_at, flavour')
      .eq('book_type', 'storybook')
      .eq('status', 'ready')
      .eq('payment_status', 'paid')
      .order('created_at', { ascending: false })
      .limit(50),
  ])
  return { started, painted, paid30, errors24, latestErrors: latestErrors ?? [], shelf, shelvable: shelvable ?? [] }
}
