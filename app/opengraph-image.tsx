import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const alt = 'StoryGennie: a personalised picture book where your child is the hero'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Share card in the v2 look: paper, ink cover with cut-paper sun and hills.
export default async function OpenGraphImage() {
  const font = await readFile(
    join(process.cwd(), 'node_modules/@fontsource/young-serif/files/young-serif-latin-400-normal.woff')
  )
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#F4EDE1', fontFamily: 'Young Serif', color: '#1E2A5A' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 70px', gap: 24 }}>
          <div style={{ fontSize: 40, display: 'flex' }}>
            story<span style={{ color: '#B83C17' }}>gennie</span>
          </div>
          <div style={{ fontSize: 66, lineHeight: 1.2, textShadow: '4px 4px 0 rgba(242,177,52,0.55)' }}>
            Once upon a time, your child was the hero.
          </div>
          <div style={{ fontSize: 30, color: '#4C4636' }}>Personalised picture books · peek at the first pages free</div>
        </div>
        <div style={{ width: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'relative', width: 300, height: 390, background: '#1E2A5A', borderRadius: '4px 14px 14px 4px', overflow: 'hidden', display: 'flex', transform: 'rotate(3deg)' }}>
            <div style={{ position: 'absolute', right: -40, top: 40, width: 160, height: 160, borderRadius: 80, background: '#F2B134' }} />
            <div style={{ position: 'absolute', left: -30, bottom: 70, width: 230, height: 110, borderRadius: '115px 115px 0 0', background: '#E4572E' }} />
            <div style={{ position: 'absolute', left: 100, bottom: 50, width: 250, height: 130, borderRadius: '125px 125px 0 0', background: '#2F7D6D' }} />
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, background: '#F4EDE1' }} />
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Young Serif', data: font, style: 'normal', weight: 400 }] }
  )
}
