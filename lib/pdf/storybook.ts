// Builds the storybook PDF (jsPDF). Moved out of /api/generate-pdf in S2 so
// it only ever renders content loaded from the database.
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

    // ── COVER PAGE ──
    doc.setFillColor(255, 255, 255)
    doc.rect(0, 0, pageWidth, pageHeight, 'F')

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
      let imageData = ''
      if (imageUrl) {
        try {
          imageData = await fetchImageAsBase64(imageUrl)
        } catch {
          imageData = ''
        }
      }
      if (imageData) {
        // Cover the square without stretching; anything outside is clipped.
        let w = pageWidth
        let h = pageHeight
        try {
          const props = doc.getImageProperties(imageData)
          const ratio = props.width / props.height
          if (ratio > 1) w = pageHeight * ratio
          else h = pageWidth / ratio
        } catch {}
        doc.saveGraphicsState()
        doc.rect(0, 0, pageWidth, pageHeight, null)
        doc.clip()
        doc.discardPath()
        doc.addImage(imageData, 'JPEG', (pageWidth - w) / 2, (pageHeight - h) / 2, w, h, '', 'FAST')
        doc.restoreGraphicsState()
      } else {
        doc.setFillColor(255, 248, 236)
        doc.rect(0, 0, pageWidth, pageHeight, 'F')
        doc.setFontSize(48)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(244, 168, 50)
        doc.text(String(page.page), pageWidth / 2, pageHeight / 2 + 8, { align: 'center' })
        doc.setFontSize(14)
        doc.text('* * *', pageWidth / 2, pageHeight / 2 + 26, { align: 'center' })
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
