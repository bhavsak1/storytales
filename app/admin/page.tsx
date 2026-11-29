import { notFound } from 'next/navigation'
import { createSupabaseServer } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/server/admin'
import { isAdmin } from '@/lib/server/admin-auth'
import { config } from '@/lib/config'
import { formatPrice } from '@/lib/pricing'
import { getOwnerStats } from '@/lib/server/owner-stats'
import { ShelfForm } from './ShelfForm'
import { unshelveBook } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Orders and costs · StoryGennie', robots: { index: false } }

interface Row {
  id: string
  created_at: string
  book_type: string
  status: string
  payment_status: string
  amount: number
  currency: string | null
}

interface CostTotal {
  order_id: string
  cost_usd: number
  input_tokens: number
  output_tokens: number
  images: number
  models: string
}

const inr = (paise: number) => formatPrice(Math.round(paise))
const usdToPaise = (usd: number) => usd * config.costs.usdToInr * 100
// S12: $/£/€ orders are shown in ₹ at the rough rates in lib/config.ts.
const RATE: Record<string, number> = {
  INR: 1,
  USD: config.costs.usdToInr,
  GBP: config.costs.gbpToInr,
  EUR: config.costs.eurToInr,
}
const toPaise = (minor: number, currency: string | null) => minor * (RATE[currency ?? 'INR'] ?? 1)

// Owner only. Orders, status, cost, revenue and margin. No child or parent
// details are shown.
export default async function AdminPage() {
  const supabase = await createSupabaseServer()
  const { data } = await supabase.auth.getUser()
  if (!isAdmin(data.user)) notFound()

  const db = getAdminClient()
  const { started, painted, paid30, errors24, latestErrors, shelf, shelvable } = await getOwnerStats()
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–')
  const [{ data: orders }, { data: totals }, { data: photoCosts }] = await Promise.all([
    db
      .from('orders')
      .select('id, created_at, book_type, status, payment_status, amount, currency')
      .order('created_at', { ascending: false })
      .limit(200),
    db.from('order_cost_totals').select('*'),
    db.from('order_costs').select('cost_usd').is('order_id', null),
  ])

  const costBy = new Map(((totals ?? []) as CostTotal[]).map((t) => [t.order_id, t]))
  const rows = ((orders ?? []) as Row[]).map((o) => {
    const cost = costBy.get(o.id)
    const costPaise = cost ? usdToPaise(Number(cost.cost_usd)) : 0
    const revenue = o.payment_status === 'paid' ? toPaise(o.amount, o.currency) : 0
    return { ...o, cost, costPaise, revenue, margin: revenue - costPaise }
  })

  const paid = rows.filter((r) => r.payment_status === 'paid')
  const unpaidPreviewCost = rows.filter((r) => r.payment_status !== 'paid').reduce((s, r) => s + r.costPaise, 0)
  const photoCost = usdToPaise((photoCosts ?? []).reduce((s, r) => s + Number(r.cost_usd), 0))
  const revenue = paid.reduce((s, r) => s + r.revenue, 0)
  const paidCost = paid.reduce((s, r) => s + r.costPaise, 0)
  const avgCost = paid.length ? paidCost / paid.length : 0

  return (
    <main className="min-h-screen bg-amber-50 p-6 text-amber-950">
      <h1 className="text-2xl font-bold mb-1">Orders and costs</h1>
      <p className="text-sm text-amber-800 mb-6">
        Latest 200 orders. Costs are estimates from the rates in <code>lib/config.ts</code> at{' '}
        ₹{config.costs.usdToInr} per US$ (set <code>USD_TO_INR</code>). $, £ and € revenue is shown in ₹ at rough
        rates (<code>GBP_TO_INR</code>, <code>EUR_TO_INR</code>).
      </p>

      <section className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8" aria-label="Totals">
        {[
          ['Paid orders', String(paid.length)],
          ['Revenue', inr(revenue)],
          ['Cost of paid books', inr(paidCost)],
          ['Average cost per paid book', inr(avgCost)],
          ['Unpaid previews + photo checks', inr(unpaidPreviewCost + photoCost)],
        ].map(([label, value]) => (
          <div key={label} className="bg-white rounded-xl p-4 border border-amber-200">
            <div className="text-xs text-amber-700">{label}</div>
            <div className="text-xl font-bold" data-testid={`total-${label}`}>{value}</div>
          </div>
        ))}
      </section>

      <section aria-labelledby="funnel-heading" className="mb-8">
        <h2 id="funnel-heading" className="text-lg font-bold mb-2">Funnel, last 30 days (storybooks)</h2>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 list-none p-0 m-0">
          {[
            ['Previews started', started, ''],
            ['Previews painted', painted, pct(painted, started)],
            ['Paid', paid30, pct(paid30, painted)],
          ].map(([label, n, rate]) => (
            <li key={label as string} className="bg-white rounded-xl p-4 border border-amber-200">
              <div className="text-xs text-amber-700">{label}</div>
              <div className="text-xl font-bold" data-testid={`funnel-${label}`}>
                {n} {rate && <span className="text-sm font-normal text-amber-800">({rate} of the step before)</span>}
              </div>
            </li>
          ))}
        </ol>
        <p className="text-xs text-amber-800 mt-2">
          Home visits and checkout opens are in Google Analytics (events start_preview, preview_ready, begin_checkout, purchase).
        </p>
      </section>

      <section aria-labelledby="errors-heading" className="mb-8">
        <h2 id="errors-heading" className="text-lg font-bold mb-2">
          Errors: <span data-testid="errors-24h">{errors24}</span> in the last 24 hours
        </h2>
        {latestErrors?.length ? (
          <ul className="bg-white rounded-xl border border-amber-200 divide-y divide-amber-100 list-none m-0 p-0 text-sm">
            {latestErrors.map((e, i) => (
              <li key={i} className="p-2 flex flex-wrap gap-x-3">
                <span className="whitespace-nowrap text-amber-700">{new Date(e.created_at).toLocaleString('en-IN')}</span>
                <span className="font-mono">{e.source} {e.route}</span>
                <span>{e.message}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">No errors recorded.</p>
        )}
      </section>

      <section aria-labelledby="shelf-heading" className="mb-8 flex flex-col gap-3">
        <h2 id="shelf-heading" className="text-lg font-bold">Home-page shelf</h2>
        <p className="text-sm m-0">Real books only, each with the parent&apos;s yes. A shelved book can be read by anyone (no PDF, no recorded voices).</p>
        {shelf.length > 0 && (
          <ul className="list-none m-0 p-0 flex flex-col gap-2">
            {shelf.map((b) => (
              <li key={b.id} className="bg-white rounded-xl border border-amber-200 p-2 flex items-center gap-3 text-sm">
                <span className="font-bold">{b.title}</span>
                <span className="font-mono">{b.order_id.slice(0, 8)}</span>
                <span>{b.tone}</span>
                <form action={unshelveBook} className="ml-auto">
                  <input type="hidden" name="id" value={b.id} />
                  <button type="submit" className="underline">Take off the shelf</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <ShelfForm
          books={(shelvable ?? []).map((o) => ({
            id: o.id as string,
            label: `${new Date(o.created_at as string).toLocaleDateString('en-IN')} · ${(o.id as string).slice(0, 8)} · ${o.flavour ?? 'story'}`,
          }))}
        />
      </section>

      <div className="overflow-x-auto bg-white rounded-xl border border-amber-200">
        <table className="w-full text-sm">
          <thead className="text-left bg-amber-100">
            <tr>
              {['Date', 'Order', 'Type', 'Status', 'Revenue', 'Cost', 'Margin', 'Usage'].map((h) => (
                <th key={h} className="p-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-amber-100" data-testid={`order-${r.id}`}>
                <td className="p-2 whitespace-nowrap">{new Date(r.created_at).toLocaleDateString('en-IN')}</td>
                <td className="p-2 font-mono">{r.id.slice(0, 8)}</td>
                <td className="p-2">{r.book_type}</td>
                <td className="p-2">{r.status}</td>
                <td className="p-2">{r.revenue ? inr(r.revenue) : '–'}</td>
                <td className="p-2" data-testid="cost">{r.cost ? inr(r.costPaise) : '–'}</td>
                <td className={`p-2 ${r.margin < 0 ? 'text-red-700' : ''}`}>{r.revenue ? inr(r.margin) : '–'}</td>
                <td className="p-2 text-xs text-amber-800">
                  {r.cost
                    ? `${r.cost.input_tokens + r.cost.output_tokens} tokens · ${r.cost.images} images · ${r.cost.models}`
                    : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}
