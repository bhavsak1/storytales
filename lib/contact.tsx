import { site } from '@/lib/site'

/** Contact line built only from configured details (no placeholders ship). */
export function ContactLine() {
  const parts: React.ReactNode[] = []
  if (site.contactEmail) parts.push(<a key="e" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>)
  if (site.whatsapp)
    parts.push(
      <a key="w" href={`https://wa.me/${site.whatsapp.replace(/\D/g, '')}`} rel="noopener">
        WhatsApp {site.whatsapp}
      </a>
    )
  parts.push(<span key="p">{site.place}</span>)
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && ' · '}
          {p}
        </span>
      ))}
    </>
  )
}
