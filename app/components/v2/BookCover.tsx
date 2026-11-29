import Image from 'next/image'

// The live cover: ink board, cut-paper sun and hills, the title and "a
// storybook for <name>". An illustration replaces the face circle when given.
export function BookCover({
  title,
  forName,
  imageUrl,
  tilt = true,
  className = '',
}: {
  title: string
  forName: string
  imageUrl?: string | null
  tilt?: boolean
  className?: string
}) {
  return (
    <figure
      aria-label={`Book cover: ${title}`}
      className={`relative w-[300px] h-[390px] sm:w-[340px] sm:h-[440px] bg-ink rounded-[4px_14px_14px_4px] shadow-[14px_16px_0_rgba(30,42,90,0.18)] overflow-hidden ${tilt ? 'rotate-2' : ''} ${className}`}
    >
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-3.5 bg-ink-deep" />
      <div aria-hidden="true" className="absolute -right-10 top-10 w-[180px] h-[180px] rounded-full bg-turmeric" />
      <div aria-hidden="true" className="absolute -left-[30px] bottom-20 w-[260px] h-[120px] rounded-t-[50%] bg-vermilion" />
      <div aria-hidden="true" className="absolute left-[120px] bottom-[60px] w-[280px] h-[150px] rounded-t-[50%] bg-green" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 bg-paper" />
      <div className="absolute left-[150px] top-[150px] w-[70px] h-[70px] rounded-full bg-paper overflow-hidden flex items-center justify-center">
        {imageUrl ? (
          <Image src={imageUrl} alt="" fill sizes="70px" className="object-cover" unoptimized />
        ) : (
          <span className="font-hand text-xs text-muted-warm text-center leading-tight">
            their
            <br />
            face
          </span>
        )}
      </div>
      <figcaption className="absolute left-9 right-7 top-[34px] flex flex-col gap-2">
        <span className="font-hand text-[17px] text-turmeric">a storybook for {forName}</span>
        <span className="font-serif text-[30px] sm:text-[34px] leading-[1.1] text-paper">{title}</span>
      </figcaption>
      <span className="absolute left-9 bottom-[26px] font-serif text-sm text-ink">storygennie</span>
    </figure>
  )
}
