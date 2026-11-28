// Helper books (S9): the printable reward chart and the "For grown-ups" page.
// Layout is worked out from the page size, so the same code prints on A4
// and US Letter. OI-06 lean: no "7 stars unlocks a bonus chapter" reward.
import type { jsPDF } from 'jspdf'
import { WEEK, withChild, type HelperExtras } from '@/lib/helpers'

export type PaperSize = 'a4' | 'letter'
export const PAPER: Record<PaperSize, { w: number; h: number }> = {
  a4: { w: 210, h: 297 },
  letter: { w: 215.9, h: 279.4 },
}
/** Printers can't print to the edge; keep everything this far in (mm). */
export const SAFE_MARGIN = 12

export interface Box { x: number; y: number; w: number; h: number }
export interface ChartLayout {
  title: Box
  label: number
  cells: Box[][]
}

/** Where the chart's title and day boxes go on a portrait page (mm). */
export function chartLayout(pageW: number, pageH: number, rows: number): ChartLayout {
  const m = SAFE_MARGIN + 4
  const labelW = rows > 1 ? 28 : 0
  const gridTop = 92
  const gridBottom = pageH - m - 30
  const cellW = (pageW - m * 2 - labelW) / WEEK.length
  const rowH = Math.min(cellW * 1.4, (gridBottom - gridTop - 10) / Math.max(1, rows))
  const cells = Array.from({ length: Math.max(1, rows) }, (_, r) =>
    WEEK.map((_, c) => ({ x: m + labelW + c * cellW, y: gridTop + 10 + r * rowH, w: cellW, h: rowH }))
  )
  return { title: { x: m, y: 30, w: pageW - m * 2, h: 50 }, label: labelW, cells }
}

function star(doc: jsPDF, cx: number, cy: number, r: number) {
  const pts: [number, number][] = []
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.45 : r
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
  }
  const lines = pts.slice(1).map(([x, y], i) => [x - pts[i][0], y - pts[i][1]])
  doc.lines(lines, pts[0][0], pts[0][1], [1, 1], 'S', true)
}

/** Draws the reward chart on the current page. */
export function drawRewardChart(doc: jsPDF, extras: HelperExtras, childName: string) {
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const rows = extras.chart.rows ?? []
  const L = chartLayout(W, H, rows.length)

  doc.setDrawColor(30, 42, 90)
  doc.setLineWidth(0.8)
  doc.rect(SAFE_MARGIN, SAFE_MARGIN, W - SAFE_MARGIN * 2, H - SAFE_MARGIN * 2, 'S')

  doc.setTextColor(30, 42, 90)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(26)
  const title = doc.splitTextToSize(withChild(extras.chart.title, childName), L.title.w)
  doc.text(title, W / 2, L.title.y + 12, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(14)
  doc.setTextColor(92, 61, 30)
  doc.text(withChild(extras.chart.subtitle, childName), W / 2, L.title.y + 14 + title.length * 11, { align: 'center' })

  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 42, 90)
  L.cells[0].forEach((c, i) => doc.text(WEEK[i], c.x + c.w / 2, c.y - 4, { align: 'center' }))
  L.cells.forEach((row, r) => {
    if (rows[r]) doc.text(rows[r], row[0].x - 3, row[0].y + row[0].h / 2, { align: 'right', baseline: 'middle' })
    row.forEach((c) => {
      doc.setDrawColor(30, 42, 90)
      doc.setLineWidth(0.5)
      doc.roundedRect(c.x + 1, c.y, c.w - 2, c.h - 2, 2, 2, 'S')
      doc.setDrawColor(244, 168, 50)
      doc.setLineWidth(0.4)
      star(doc, c.x + c.w / 2, c.y + (c.h - 2) / 2, Math.min(c.w, c.h) * 0.22)
    })
  })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(92, 61, 30)
  doc.text('Colour in a star, or stick one on. Every try counts.', W / 2, H - SAFE_MARGIN - 14, { align: 'center' })
  doc.setFontSize(9)
  doc.text('storygennie.com', W / 2, H - SAFE_MARGIN - 6, { align: 'center' })
}

/** Draws the "For grown-ups" page on the current page. */
export function drawGrownUps(doc: jsPDF, extras: HelperExtras, childName: string) {
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const m = SAFE_MARGIN + 10
  doc.setTextColor(30, 42, 90)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  doc.text('For grown-ups', m, 40)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(13)
  doc.setTextColor(45, 27, 0)
  let y = 56
  for (const tip of extras.grown_ups ?? []) {
    const lines = doc.splitTextToSize(withChild(tip, childName), W - m * 2 - 8)
    doc.setFillColor(244, 168, 50)
    doc.circle(m + 1.5, y - 1.5, 1.5, 'F')
    doc.text(lines, m + 8, y, { lineHeightFactor: 1.5 })
    y += lines.length * 7 + 6
  }
  doc.setFontSize(11)
  doc.setFont('helvetica', 'italic')
  doc.setTextColor(92, 61, 30)
  doc.text('General guidance, not medical advice.', m, Math.max(y + 8, H - m - 10))
}

/** The chart on its own, to print at home. */
export async function renderRewardChartPdf(extras: HelperExtras, childName: string, size: PaperSize): Promise<Buffer> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: size })
  drawRewardChart(doc, extras, childName)
  return Buffer.from(doc.output('arraybuffer'))
}
