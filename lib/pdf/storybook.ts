// Builds the storybook PDF (jsPDF). Moved out of /api/generate-pdf in S2 so
// it only ever renders content loaded from the database.
import { pullQuote } from '@/lib/reader'
import { fetchImageAsBase64 } from './images'
import type { HelperExtras } from '@/lib/helpers'
import { drawGrownUps, drawRewardChart } from './helper-extras'

export interface StoryPdfPage {
  page: number
  text: string
  scene?: string
}

export interface StoryPdfInput {
  title: string
  pages: StoryPdfPage[]
  illustrations: (string | null)[]
  childName: string
  dedication: string
  /** Helper books (S9): reward chart and "For grown-ups" pages before The End. */
  extras?: HelperExtras | null
}

export async function renderStorybookPdf(input: StoryPdfInput): Promise<Buffer> {
  const { title, pages, illustrations, childName, dedication, extras } = input
    const { jsPDF } = await import('jspdf')
    // Square 210 mm pages, ready for a square printed book: each story page
    // is a spread, the picture on a left-hand page and the words on the
    // right-hand page opposite it. Cover, inside cover and dedication come
    // first so every picture lands on a left-hand page.
    const SIDE = 210
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [SIDE, SIDE],
    })

    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    // Each picture is fetched once (page 1's picture is also the cover).
    const fetched = new Map<string, Promise<string>>()
    const imageFor = (url: string | null | undefined): Promise<string> => {
      if (!url) return Promise.resolve('')
      if (!fetched.has(url)) fetched.set(url, fetchImageAsBase64(url).catch(() => ''))
      return fetched.get(url)!
    }
    /** Draws a picture to fill the box without stretching; the overflow is clipped. */
    const coverBox = (data: string, x: number, y: number, bw: number, bh: number) => {
      let w = bw
      let h = bh
      try {
        const props = doc.getImageProperties(data)
        const ratio = props.width / props.height
        if (ratio > bw / bh) w = bh * ratio
        else h = bw / ratio
      } catch {}
      doc.saveGraphicsState()
      doc.rect(x, y, bw, bh, null)
      doc.clip()
      doc.discardPath()
      doc.addImage(data, 'JPEG', x + (bw - w) / 2, y + (bh - h) / 2, w, h, '', 'FAST')
      doc.restoreGraphicsState()
    }

    // ── COVER PAGE ──
    // The first picture fills the top of the cover; the title sits below it.
    const coverPicture = await imageFor(illustrations.find((u) => !!u))
    doc.setFillColor(255, 255, 255)
    doc.rect(0, 0, pageWidth, pageHeight, 'F')
    if (coverPicture) {
      const band = 62
      coverBox(coverPicture, 0, 0, pageWidth, pageHeight - band)
      doc.setFillColor(255, 248, 236)
      doc.rect(0, pageHeight - band, pageWidth, band, 'F')
      doc.setFontSize(22)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(45, 27, 0)
      const coverTitle = doc.splitTextToSize(title, pageWidth - 30).slice(0, 2)
      doc.text(coverTitle, pageWidth / 2, pageHeight - band + 17, { align: 'center', lineHeightFactor: 1.25 })
      doc.setFontSize(12)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(92, 61, 30)
      doc.text(`A personalized story for ${childName}`, pageWidth / 2, pageHeight - 18, { align: 'center' })
      doc.setFontSize(9)
      doc.setTextColor(244, 168, 50)
      doc.text('Created with StoryGennie', pageWidth / 2, pageHeight - 9, { align: 'center' })
    } else {

    // Decorative border
    doc.setDrawColor(244, 168, 50)
    doc.setLineWidth(1)
    doc.roundedRect(8, 8, pageWidth - 16, pageHeight - 16, 5, 5, 'S')
    doc.setLineWidth(0.3)
    doc.setDrawColor(244, 200, 150)
    doc.roundedRect(11, 11, pageWidth - 22, pageHeight - 22, 4, 4, 'S')

    // Cover emoji
    // Decorative stars
doc.setFontSize(24)
doc.setTextColor(244, 168, 50)
doc.text('* * *', pageWidth / 2, 60, { align: 'center' })

    // Cover title
    doc.setFontSize(28)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(45, 27, 0)
    const titleLines = doc.splitTextToSize(title, pageWidth - 40)
    doc.text(titleLines, pageWidth / 2, 85, { align: 'center' })

    // Decorative line
    doc.setDrawColor(244, 168, 50)
    doc.setLineWidth(0.5)
    doc.line(40, 115, pageWidth - 40, 115)

    // Subtitle
    doc.setFontSize(14)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(92, 61, 30)
    doc.text(`A personalized story for ${childName}`, pageWidth / 2, 128, { align: 'center' })

    // Brand
    doc.setFontSize(11)
    doc.setTextColor(244, 168, 50)
    doc.text('✨  Created with StoryGennie  ✨', pageWidth / 2, 145, { align: 'center' })
    }

    // ── INSIDE COVER (left, blank) and DEDICATION (right) ──
    doc.addPage([SIDE, SIDE], 'portrait')
    doc.addPage([SIDE, SIDE], 'portrait')
    {
      const text = dedication || `This book belongs to ${childName}`
      doc.setDrawColor(244, 168, 50)
      doc.setLineWidth(0.4)
      doc.line(40, pageHeight / 2 - 30, pageWidth - 40, pageHeight / 2 - 30)
      if (dedication) {
        doc.setFontSize(10)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(244, 168, 50)
        doc.text('A SPECIAL MESSAGE', pageWidth / 2, pageHeight / 2 - 20, { align: 'center' })
      }
      doc.setFontSize(15)
      doc.setFont('helvetica', 'italic')
      doc.setTextColor(45, 27, 0)
      const dedLines = doc.splitTextToSize(text, pageWidth - 60)
      doc.text(dedLines, pageWidth / 2, pageHeight / 2, { align: 'center', lineHeightFactor: 1.8 })
      doc.setLineWidth(0.4)
      doc.line(40, pageHeight / 2 + 25, pageWidth - 40, pageHeight / 2 + 25)
    }

    // ── STORY PAGES ──
    // Left page: the picture, edge to edge. Right page: the words, sized to
    // fit. A page without a picture gets a quiet decorated left page so the
    // words still sit on the right.
    const footer = () => {
      doc.setFontSize(8)
      doc.setTextColor(196, 162, 101)
      doc.setFont('helvetica', 'normal')
      doc.text(`STORYGENNIE  ·  ${childName.toUpperCase()}'S STORY`, pageWidth / 2, pageHeight - 7, { align: 'center' })
    }
    for (const page of pages) {
      // Left-hand page
      doc.addPage([SIDE, SIDE], 'portrait')
      const imageUrl = illustrations[page.page - 1]
      const imageData = await imageFor(imageUrl)
      if (imageData) {
        coverBox(imageData, 0, 0, pageWidth, pageHeight)
      } else {
        // No picture: a soft dotted page with a line from the story.
        doc.setFillColor(255, 248, 236)
        doc.rect(0, 0, pageWidth, pageHeight, 'F')
        doc.setFillColor(244, 200, 150)
        for (let y = 12; y < pageHeight; y += 12) {
          for (let x = (y / 12) % 2 ? 12 : 18; x < pageWidth; x += 12) doc.circle(x, y, 0.5, 'F')
        }
        const line = pullQuote(page.text)
        doc.setFillColor(255, 248, 236)
        doc.roundedRect(30, pageHeight / 2 - 45, pageWidth - 60, 90, 6, 6, 'F')
        doc.setFontSize(19)
        doc.setFont('helvetica', 'italic')
        doc.setTextColor(92, 61, 30)
        const quoteLines = doc.splitTextToSize(`“${line}”`, pageWidth - 84).slice(0, 5)
        const qh = quoteLines.length * 19 * 0.3528 * 1.5
        doc.text(quoteLines, pageWidth / 2, pageHeight / 2 - qh / 2 + 6, { align: 'center', lineHeightFactor: 1.5 })
        doc.setFontSize(12)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(244, 168, 50)
        doc.text('* * *', pageWidth / 2, pageHeight / 2 + 36, { align: 'center' })
      }

      // Right-hand page: the words, as large as fits (11–18 pt).
      doc.addPage([SIDE, SIDE], 'portrait')
      const pad = 26
      const room = pageHeight - pad * 2 - 10
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(45, 27, 0)
      let size = 18
      let lines: string[] = []
      let lineH = 0
      for (; size >= 11; size -= 0.5) {
        doc.setFontSize(size)
        lines = doc.splitTextToSize(page.text, pageWidth - pad * 2)
        lineH = size * 0.3528 * 1.6
        if (lines.length * lineH <= room) break
      }
      const blockH = lines.length * lineH
      const top = Math.max(pad, (pageHeight - blockH) / 2) + lineH * 0.7
      doc.text(lines, pad, top, { lineHeightFactor: 1.6 })
      doc.setFontSize(9)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(244, 168, 50)
      doc.text(`${page.page}`, pageWidth - pad, pageHeight - 14, { align: 'right' })
      footer()
    }

    if (extras) {
      doc.addPage('a4', 'portrait')
      drawRewardChart(doc, extras, childName)
      doc.addPage('a4', 'portrait')
      drawGrownUps(doc, extras, childName)
    }

    // ── LAST PAGE ──
    doc.addPage([SIDE, SIDE], 'portrait')
    doc.setFillColor(255, 255, 255)
    doc.rect(0, 0, pageWidth, pageHeight, 'F')

    doc.setDrawColor(244, 168, 50)
    doc.setLineWidth(1)
    doc.roundedRect(8, 8, pageWidth - 16, pageHeight - 16, 5, 5, 'S')

    doc.setFontSize(36)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(244, 168, 50)
    doc.text('The End', pageWidth / 2, pageHeight / 2 - 16, { align: 'center' })

    doc.setDrawColor(244, 168, 50)
    doc.setLineWidth(0.5)
    doc.line(50, pageHeight / 2 - 6, pageWidth - 50, pageHeight / 2 - 6)

    doc.setFontSize(13)
    doc.setFont('helvetica', 'italic')
    doc.setTextColor(92, 61, 30)
    doc.text(
      `~ ${childName}'s magical adventure ~`,
      pageWidth / 2, pageHeight / 2 + 6,
      { align: 'center' }
    )

    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(196, 162, 101)
    doc.text('storygennie.com', pageWidth / 2, pageHeight / 2 + 18, { align: 'center' })

  return Buffer.from(doc.output('arraybuffer'))
}
