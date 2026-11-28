import type { ReactNode } from 'react'

// The Post envelope: a letter (children) peeking out of an ink envelope with
// a pointed flap, the "to" line, and slots for a stamp and a postmark.
export function Envelope({
  to,
  from,
  stamp,
  postmark,
  children,
}: {
  to: string
  from?: string
  stamp?: ReactNode
  postmark?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="relative h-[430px] w-full max-w-[360px]">
      <div className="absolute left-3.5 right-3.5 top-0 h-[350px] bg-paper-light rounded-[3px] p-3 flex flex-col gap-2.5 shadow-[0_6px_14px_rgba(30,42,90,0.12)] overflow-hidden">
        {children}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-40 bg-ink rounded-[3px] [clip-path:polygon(0_20%,50%_0,100%_20%,100%_100%,0_100%)]"
      />
      <div className="absolute left-5 bottom-5 flex flex-col text-paper">
        <span className="font-hand text-base text-turmeric">to</span>
        <span className="font-serif text-[28px] leading-none">{to}</span>
        {from && <span className="text-[13px] text-[#C9CDE6]">{from}</span>}
      </div>
      {stamp && <div className="absolute right-[18px] bottom-[26px]">{stamp}</div>}
      {postmark && <div className="absolute right-[58px] bottom-[68px]">{postmark}</div>}
    </div>
  )
}
