// Short questions and answers on a landing page, plus matching FAQPage
// structured data so search engines and AI assistants can quote them.
// Answers are plain strings: the same text goes into the page and the schema.
export function PageFaq({ title = 'Questions parents ask', items }: { title?: string; items: [string, string][] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
  return (
    <section aria-labelledby="page-faq" className="max-w-[760px] flex flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <h2 id="page-faq" className="m-0 mb-2 font-serif font-normal text-[30px]">{title}</h2>
      {items.map(([q, a]) => (
        <details key={q} className="border-t border-rule py-3">
          <summary className="font-bold text-[17px] cursor-pointer min-h-11 flex items-center">{q}</summary>
          <p className="mt-1 mb-2 text-[16px] leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </section>
  )
}
