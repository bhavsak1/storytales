import { validateExternalUrl } from '@/lib/security'

/** Fetches an illustration for the PDF. Every URL passes the SSRF guard. */
export async function fetchImageAsBase64(url: string): Promise<string> {
  try {
    const safeUrl = await validateExternalUrl(url)
    const response = await fetch(safeUrl, { redirect: 'error' })
    if (!response.ok) return ''
    const buffer = await response.arrayBuffer()
    const base64 = Buffer.from(buffer).toString('base64')
    const contentType = response.headers.get('content-type') || 'image/jpeg'
    return `data:${contentType};base64,${base64}`
  } catch {
    return ''
  }
}
