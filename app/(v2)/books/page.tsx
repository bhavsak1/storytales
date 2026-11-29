import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Shell } from '@/app/components/v2'
import { formatPrice } from '@/lib/pricing'
import { site } from '@/lib/site'
import { createSupabaseServer } from '@/lib/supabase-server'
import { getAdminClient } from '@/lib/server/admin'
import { codeFor, referralDiscount } from '@/lib/server/referrals'
import { previewExpiresAt } from '@/lib/generation/preview'
import { formatDelivery } from '@/lib/post'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'My books · StoryGennie', robots: { index: false } }

interface Row {
  id: string
  child_name: string
  status: string
  previewed_at: string | null
  preview: { title?: string } | null
  gift: boolean
  details: { dedication?: string } | null
  created_at: string
  flavour: string
  stories: { title: string }[] | null
}

type Tile = { id: string; title: string; label: string; tone: string; note: string; href: string; cover: 'ink' | 'vermilion' | 'paper' }

const STATUS = ['paid', 'generating', 'ready', 'failed', 'previewed']

function when(d: Date): string {
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: 'numeric', minute: '2-digit' })
}

type PostInfo = { order_id: string; status: string; deliver_at: string; time_zone: string }

/** A Post's line under its tile. */
function postNote(p: PostInfo | undefined): string {
  if (!p) return ''
  if (p.status === 'sent') return 'Posted to the family'
  if (p.status === 'cancelled') return 'Post cancelled'
  if (p.status === 'failed') return 'The post didn’t go. Please contact us.'
  return `Posting ${formatDelivery(p.deliver_at, p.time_zone)}`
}

function shelfTiles(rows: Row[], posts: Map<string, PostInfo>, now = Date.now()): Tile[] {
  const tiles: Tile[] = []
  for (const r of rows) {
    const title = r.stories?.[0]?.title || r.preview?.title || `${r.child_name}'s book`
    if (r.status === 'ready') {
      tiles.push({ id: r.id, title, label: 'Ready · read or download', tone: 'bg-green-strong/15 text-green-strong', note: r.flavour === 'post' ? postNote(posts.get(r.id)) : r.details?.dedication ? 'With a note on the first page' : '', href: `/read/${r.id}`, cover: 'ink' })
    } else if (r.status === 'paid' || r.status === 'generating') {
      tiles.push({ id: r.id, title, label: 'Painting…', tone: 'bg-turmeric/30 text-ink', note: r.flavour === 'post' ? postNote(posts.get(r.id)) : 'We’ll email you when it’s done', href: `/books/${r.id}/making`, cover: 'vermilion' })
    } else if (r.status === 'failed') {
      tiles.push({ id: r.id, title, label: 'Stopped · try again', tone: 'bg-vermilion-wash text-vermilion-strong', note: 'You won’t be charged again', href: `/books/${r.id}/making`, cover: 'vermilion' })
    } else {
      const exp = previewExpiresAt(r.previewed_at)
      if (!exp || exp.getTime() <= now) continue
      tiles.push({ id: r.id, title, label: `Preview · unlock by ${when(exp)}`, tone: 'bg-vermilion-wash text-vermilion-strong', note: '2 pages painted', href: `/preview/${r.id}`, cover: 'paper' })
    }
  }
  return tiles
}

// S8 "Your shelf": every book, what state it's in, and the referral code.
export default async function MyBooksPage() {
  const supabase = await createSupabaseServer()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user || user.is_anonymous) redirect('/login?next=/books')

  const admin = getAdminClient()
  const { data: rows } = await admin
    .from('orders')
    .select('id, child_name, status, previewed_at, preview, gift, details, created_at, flavour, stories(title)')
    .eq('user_id', user.id)
    .eq('book_type', 'storybook')
    .in('status', STATUS)
    .order('created_at', { ascending: false })

  const postIds = ((rows ?? []) as Row[]).filter((r) => r.flavour === 'post').map((r) => r.id)
  const { data: postRows } = postIds.length
    ? await admin.from('post_deliveries').select('order_id, status, deliver_at, time_zone').in('order_id', postIds)
    : { data: [] }
  const posts = new Map(((postRows ?? []) as PostInfo[]).map((p) => [p.order_id, p]))
  const tiles = shelfTiles((rows ?? []) as Row[], posts)
  const books = tiles.filter((t) => t.cover !== 'paper').length
  const previews = tiles.length - books

  const discount = await referralDiscount()
  const firstName = ((rows ?? []) as Row[])[0]?.child_name ?? ''
  const code = discount > 0 ? await codeFor(user.id, firstName) : null
  const { data: credits } = await admin.from('referral_credits').select('amount_minor').eq('user_id', user.id).is('used_order_id', null)
  const creditTotal = (credits ?? []).reduce((s, c) => s + (c.amount_minor as number), 0)
  const shareText = code
    ? `I made a storybook where my child is the hero. Use my code ${code} for ${formatPrice(discount)} off your first one: ${site.url}`
    : ''

  return (
    <Shell>
      <div className="max-w-[1240px] mx-auto px-4 sm:px-7 pb-16 flex flex-col gap-8">
        <div>
          <h1 className="m-0 font-serif text-[44px] sm:text-[54px]">Your shelf</h1>
          <p className="m-0 font-hand text-xl text-muted-warm">
            {books} {books === 1 ? 'book' : 'books'}
            {previews ? ` · ${previews} ${previews === 1 ? 'preview' : 'previews'} waiting` : ''}
          </p>
        </div>

        <ul className="m-0 p-0 list-none grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-end border-b-[14px] border-wood pb-6">
          {tiles.map((t) => (
            <li key={t.id} className="flex flex-col gap-2.5">
              <Link
                href={t.href}
                className={`relative block h-[260px] rounded-[3px_10px_10px_3px] no-underline p-5 overflow-hidden shadow-[8px_8px_0_rgba(30,42,90,0.15)] ${
                  t.cover === 'ink' ? 'bg-ink text-paper' : t.cover === 'vermilion' ? 'bg-vermilion-strong text-on-vermilion' : 'bg-paper-light text-ink border-2 border-dashed border-wood'
                }`}
              >
                <span className="relative z-10 font-serif text-[24px] leading-tight block">{t.title}</span>
                <span aria-hidden="true" className={`absolute -right-6 top-6 w-28 h-28 rounded-full ${t.cover === 'paper' ? 'bg-turmeric/40' : 'bg-turmeric'}`} />
                {t.cover === 'paper' && (
                  <span aria-hidden="true" className="absolute right-0 bottom-0 w-20 h-20 bg-vermilion-strong [clip-path:polygon(100%_0,100%_100%,0_100%)]" />
                )}
              </Link>
              <span className={`self-start rounded-full px-3 py-1 text-sm font-bold ${t.tone}`}>{t.label}</span>
              {t.note && <span className="text-sm text-muted">{t.note}</span>}
            </li>
          ))}
          <li>
            <Link href="/" className="h-[260px] border-2 border-dashed border-wood rounded-[6px] flex flex-col items-center justify-center gap-2 text-center no-underline p-5">
              <span aria-hidden="true" className="w-14 h-14 rounded-full border-2 border-ink flex items-center justify-center text-2xl">+</span>
              <span className="font-serif text-[24px]">A new story</span>
              <span className="font-hand text-muted-warm">same child, a sibling, or a friend&apos;s birthday</span>
            </Link>
          </li>
        </ul>

        {code && (
          <section aria-label="Give and get" className="border-2 border-ink rounded-[6px] p-5 flex flex-wrap gap-5 items-center justify-between bg-paper-light">
            <p className="m-0 max-w-[560px]">
              <strong>
                Give {formatPrice(discount)} off, get {formatPrice(discount)} off.
              </strong>{' '}
              Your code makes a friend&apos;s first book cheaper, and your next one too.
              {creditTotal > 0 && <> You have <strong>{formatPrice(creditTotal)}</strong> off your next book.</>}
            </p>
            <div className="flex flex-wrap gap-3 items-center">
              <span data-testid="referral-code" className="font-serif text-[26px] text-vermilion-strong border-2 border-dashed border-vermilion-strong px-4 py-1.5 tracking-wide">
                {code}
              </span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-12 px-5 inline-flex items-center rounded-[4px] bg-ink text-paper no-underline font-bold"
              >
                Share on WhatsApp
              </a>
            </div>
          </section>
        )}
      </div>
    </Shell>
  )
}
