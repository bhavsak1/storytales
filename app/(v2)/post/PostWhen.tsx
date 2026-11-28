'use client'

import { TIME_PRESETS, TIME_ZONES } from '@/lib/post'

// The postmark: delivery date, a time (7 am / noon / bedtime or exact) and
// the time zone (India by default). Used by the address form and the edit page.
export function PostWhen({
  value,
  minDate,
  onChange,
}: {
  value: { date: string; time: string; timeZone: string }
  minDate: string
  onChange: (patch: { date?: string; time?: string; timeZone?: string }) => void
}) {
  const field = 'min-h-12 px-3 border-2 border-ink rounded-[4px] bg-paper-light text-ink text-[17px]'
  return (
    <fieldset className="m-0 p-0 border-0 flex flex-col gap-3">
      <legend className="font-bold text-[15px] mb-1">Deliver on</legend>
      <div className="flex flex-wrap gap-3 items-end">
        <label className="flex flex-col gap-1 text-sm font-bold">
          Delivery date
          <input type="date" className={field} value={value.date} min={minDate || undefined} onChange={(e) => onChange({ date: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          Delivery time
          <input type="time" className={field} value={value.time} onChange={(e) => onChange({ time: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          Time zone
          <select className={field} value={value.timeZone} onChange={(e) => onChange({ timeZone: e.target.value })}>
            {TIME_ZONES.map((z) => (
              <option key={z.id} value={z.id}>{z.label}</option>
            ))}
          </select>
        </label>
      </div>
      <div role="group" aria-label="Quick times" className="flex flex-wrap gap-2">
        {TIME_PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={value.time === p.value}
            onClick={() => onChange({ time: p.value })}
            className={`min-h-11 px-4 rounded-full border-2 border-ink font-bold cursor-pointer ${value.time === p.value ? 'bg-ink text-paper' : 'bg-transparent text-ink'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <p className="m-0 text-sm text-muted">Times are in the zone you pick (India time by default). You can change it any time before it&apos;s posted.</p>
    </fieldset>
  )
}
