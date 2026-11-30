// Finished books: PDF build/save and the "book ready" email. Content always
// comes from the database, never from the browser.
import { config } from '@/lib/config'
import { getEmail } from '@/lib/providers'
import { renderStorybookPdf, type StoryPdfPage } from '@/lib/pdf/storybook'
import { renderColoringPdf, type ColoringPdfPage } from '@/lib/pdf/coloring'
import { renderHeritagePdf } from '@/lib/pdf/heritage'
import type { HeritagePage } from '@/lib/heritage'
import { getGlossary } from './glossary'
import { getAdminClient } from './admin'
import { removePdf, uploadPdf } from './storage'
import type { OrderRow } from './orders'
import { getTopic } from './topics'
import type { HelperExtras } from '@/lib/helpers'

export interface StoryRow {
  id: string
  order_id: string
  title: string
  pages_json: unknown[]
  pdf_path: string | null
  pdf_url: string | null
}

export function bookPdfRoute(storyId: string): string {
  return `/api/books/${storyId}/pdf`
}

export async function getStoryForOrder(orderId: string): Promise<StoryRow | null> {
  const { data } = await getAdminClient()
    .from('stories')
    .select('id, order_id, title, pages_json, pdf_path, pdf_url')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return (data as StoryRow | null) ?? null
}

/** Illustration URLs indexed by page (null for text-only pages). */
async function illustrationsFor(story: StoryRow): Promise<(string | null)[]> {
  const { data } = await getAdminClient()
    .from('illustrations')
    .select('page_number, image_url')
    .eq('story_id', story.id)
  const byPage = new Map((data ?? []).map((r) => [r.page_number as number, r.image_url as string]))
  return (story.pages_json as { page: number }[]).map((p) => byPage.get(p.page) ?? null)
}

/** The reward chart and grown-ups tips for a Helper book, else null. */
export async function helperExtrasFor(order: Pick<OrderRow, 'flavour' | 'topic_slug'>): Promise<HelperExtras | null> {
  if (order.flavour !== 'helper' || !order.topic_slug) return null
  return (await getTopic(order.topic_slug))?.extras ?? null
}

/**
 * The storybook PDF layout version. Bump it when the storybook PDF layout
 * changes: a saved PDF from an older layout is rebuilt the next time it is
 * downloaded, so every book gets the new layout.
 */
export const STORYBOOK_PDF_LAYOUT = 2

function usesStorybookLayout(order: Pick<OrderRow, 'flavour' | 'book_type'>): boolean {
  return order.flavour !== 'heritage' && order.book_type !== 'coloringbook'
}

/** Where the PDF is saved: one folder per user; storybooks carry the layout version. */
export function bookPdfPath(order: Pick<OrderRow, 'id' | 'user_id' | 'flavour' | 'book_type'>): string {
  return usesStorybookLayout(order)
    ? `${order.user_id}/${order.id}.v${STORYBOOK_PDF_LAYOUT}.pdf`
    : `${order.user_id}/${order.id}.pdf`
}

/** True when the saved PDF is missing or was built with an older layout. */
export function pdfIsStale(order: Pick<OrderRow, 'id' | 'user_id' | 'flavour' | 'book_type'>, story: Pick<StoryRow, 'pdf_path'>): boolean {
  return !story.pdf_path || story.pdf_path !== bookPdfPath(order)
}

/** Builds and saves the PDF once per layout version. Returns the storage path. */
export async function ensureBookPdf(order: OrderRow, story: StoryRow): Promise<string> {
  if (story.pdf_path && !pdfIsStale(order, story)) return story.pdf_path
  const illustrations = await illustrationsFor(story)
  const dedication = order.details?.dedication || ''
  const heritage = order.flavour === 'heritage' ? order.details?.heritage : null
  const pdf = heritage
    ? await renderHeritagePdf({
        title: story.title,
        childName: order.child_name,
        dedication,
        lang: heritage.lang,
        mode: heritage.mode,
        pages: story.pages_json as HeritagePage[],
        illustrations,
        glossary: await getGlossary(heritage.lang),
      })
    : order.book_type === 'coloringbook'
      ? await renderColoringPdf({
          title: story.title,
          pages: story.pages_json as ColoringPdfPage[],
          illustrations,
          childName: order.child_name,
          dedication,
          mode: order.details?.mode === '123' ? '123' : 'abc',
        })
      : await renderStorybookPdf({
          title: story.title,
          pages: story.pages_json as StoryPdfPage[],
          illustrations,
          childName: order.child_name,
          dedication,
          extras: await helperExtrasFor(order),
        })
  // Folder per user so an owner's files can be found (and deleted) together.
  const path = bookPdfPath(order)
  await uploadPdf(path, pdf)
  await getAdminClient()
    .from('stories')
    .update({ pdf_path: path, pdf_url: bookPdfRoute(story.id) })
    .eq('id', story.id)
  // The copy in the old layout is replaced, not kept alongside.
  if (story.pdf_path && story.pdf_path !== path) await removePdf(story.pdf_path)
  return path
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

/** Sends the "book ready" email to the address saved on the order. */
export async function sendBookReadyEmail(order: OrderRow, story: StoryRow): Promise<void> {
  const to = order.details?.email
  if (!to) return
  const name = escapeHtml(order.child_name || 'Your child')
  const title = escapeHtml(story.title || 'Your storybook')
  const link = `${config.appUrl}${bookPdfRoute(story.id)}`
  const { error } = await getEmail().emails.send({
    from: 'StoryGennie <onboarding@resend.dev>',
    to,
    subject: `${order.child_name || 'Your'}'s Storybook is Ready! 📖 - StoryGennie`,
    html: `
  <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: #FFF8EE;">
    <div style="text-align: center; margin-bottom: 32px;">
      <h1 style="font-size: 32px; color: #2D1B00; margin: 0;">StoryGennie</h1>
      <p style="color: #9E8060; font-size: 14px; margin: 4px 0 0;">Personalized storybooks for every child</p>
    </div>
    <div style="background: white; border-radius: 16px; padding: 32px; border: 1px solid #E8D5A0;">
      <h2 style="color: #2D1B00; font-size: 22px; margin: 0 0 12px;">${name}'s storybook is ready! 🎉</h2>
      <p style="color: #5C3D1E; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
        We've created a personalized storybook called <strong>"${title}"</strong> just for ${name}.
        Click the button below to download it. You may be asked to sign in first.
      </p>
      <div style="text-align: center; margin: 32px 0;">
        <a href="${link}" style="background: #F4A832; color: white; padding: 16px 32px; border-radius: 12px; text-decoration: none; font-size: 18px; font-weight: bold; display: inline-block;">
          Download Storybook 📄
        </a>
      </div>
      <p style="color: #9E8060; font-size: 13px; text-align: center; margin: 0;">You can also find it any time under My books.</p>
    </div>
    <div style="text-align: center; margin-top: 24px;">
      <p style="color: #9E8060; font-size: 12px;">Made with love by StoryGennie ✨</p>
      <p style="color: #9E8060; font-size: 11px; margin-top: 4px;"><a href="https://storygennie.com" style="color: #F4A832;">storygennie.com</a></p>
    </div>
  </div>`,
  })
  if (error) throw new Error('Email failed')
}
