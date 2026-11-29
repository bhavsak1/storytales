export interface StitchStep {
  label: string
  state: 'done' | 'active' | 'todo'
  note?: string
}

// "Stitching the book together": a dashed thread with one knot per step.
export function StitchProgress({ steps }: { steps: StitchStep[] }) {
  return (
    <ol className="m-0 p-0 list-none flex flex-col border-l-[3px] border-dashed border-ink ml-2.5">
      {steps.map((s, i) => (
        <li
          key={s.label}
          aria-current={s.state === 'active' ? 'step' : undefined}
          className={`relative pl-5 text-[15px] font-bold ${i < steps.length - 1 ? 'pb-4' : ''} ${
            s.state === 'todo' ? 'text-[#5E584A]' : ''
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute -left-2.5 top-px w-[17px] h-[17px] rounded-full box-border ${
              s.state === 'done'
                ? 'bg-green'
                : s.state === 'active'
                  ? 'bg-turmeric shadow-[0_0_0_4px_#FBE7BD]'
                  : 'bg-paper border-2 border-[#9A9282]'
            }`}
          />
          <span className="sr-only">{s.state === 'done' ? 'Done: ' : s.state === 'active' ? 'In progress: ' : 'Next: '}</span>
          {s.label}
          {s.note && <span className="font-normal text-muted"> · {s.note}</span>}
        </li>
      ))}
    </ol>
  )
}
