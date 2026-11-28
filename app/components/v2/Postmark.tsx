// A round postmark, slightly tilted, showing when the Post arrives.
export function Postmark({
  date,
  time,
  className = '',
  tone = 'turmeric',
}: {
  date: string
  time?: string
  className?: string
  tone?: 'turmeric' | 'ink'
}) {
  const color = tone === 'turmeric' ? 'border-turmeric text-turmeric' : 'border-ink text-ink'
  return (
    <span
      role="img"
      aria-label={`Postmarked ${date}${time ? ` at ${time}` : ''}`}
      className={`inline-flex w-20 h-20 rounded-full border-2 flex-col items-center justify-center -rotate-[14deg] text-[10px] font-bold tracking-[0.12em] uppercase ${color} ${className}`}
    >
      <span aria-hidden="true">{date}</span>
      {time && (
        <span aria-hidden="true" className="font-hand text-base tracking-normal normal-case">
          {time}
        </span>
      )}
    </span>
  )
}
