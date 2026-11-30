import Link from 'next/link'
import type { ReactNode } from 'react'

/**
 * Small building blocks shared by the blog articles.
 * Styling comes from the `.blog-body` rules in app/blog/[slug]/page.tsx.
 */

const CARD = 'bg-white rounded-2xl border-2 border-amber-100 p-6'
const CARD_SHADOW = { boxShadow: '0 4px 16px rgba(45,27,0,0.06)' }

/** "In this article" list. Each item is [anchor id, label]. */
export function Toc({ items }: { items: [string, string][] }) {
  return (
    <nav aria-label="In this article" className={`${CARD} mb-10`} style={CARD_SHADOW}>
      <div className="fredoka text-base text-amber-900 mb-3">📋 In this article</div>
      {items.map(([id, label], i) => (
        <a key={id} href={`#${id}`} className="toc-link">
          {i + 1}. {label}
        </a>
      ))}
    </nav>
  )
}

/** A short, direct answer at the top: what a skimming reader (or an answer engine) needs. */
export function ShortAnswer({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl p-6 mb-8" style={{ background: '#FFF5E8', border: '2px solid #F4C87A' }}>
      <div className="fredoka text-base text-amber-900 mb-2">The short answer</div>
      <div className="text-amber-900 leading-relaxed [&>p]:mb-2 [&>p:last-child]:mb-0">{children}</div>
    </div>
  )
}

/** Numbered steps in a card. */
export function Steps({ steps }: { steps: { title: string; body: ReactNode }[] }) {
  return (
    <ol className={`${CARD} my-6 list-none`} style={{ ...CARD_SHADOW, paddingLeft: '1.5rem' }}>
      {steps.map((s, i) => (
        <li key={s.title} className="flex items-start gap-4 mb-4 last:mb-0">
          <span
            className="fredoka w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-base"
            style={{ background: '#FFF0D0', border: '2px solid #F4C87A', color: '#92400e' }}
            aria-hidden="true"
          >
            {i + 1}
          </span>
          <span>
            <strong className="fredoka font-normal text-base">{s.title}</strong>
            <span className="block text-sm text-amber-700 mt-1 leading-relaxed">{s.body}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** A soft call to action inside the article body. */
export function InlineCta({ href, label, note }: { href: string; label: string; note?: string }) {
  return (
    <p className="text-center my-8">
      <Link
        href={href}
        className="inline-block text-white px-6 py-3 rounded-full"
        style={{ background: 'linear-gradient(135deg, #F4867A, #D9604F)', textDecoration: 'none', color: '#fff' }}
      >
        {label}
      </Link>
      {note && <span className="block text-sm text-amber-700 mt-2">{note}</span>}
    </p>
  )
}

/**
 * Questions and answers, plus matching FAQPage structured data.
 * Answers are plain strings so the same text goes into the page and the schema.
 */
export function Faq({ id = 'faq', title = 'Questions parents ask', items }: { id?: string; title?: string; items: [string, string][] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
  return (
    <section aria-labelledby={id}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <h2 id={id}>❓ {title}</h2>
      {items.map(([q, a]) => (
        <div key={q}>
          <h3>{q}</h3>
          <p>{a}</p>
        </div>
      ))}
    </section>
  )
}
