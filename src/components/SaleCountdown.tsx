'use client'

import { useSecondsLeft } from '../hooks/useSales'

const two = (value: number) => String(value).padStart(2, '0')

/** Counts down to the end of a sale. `compact` is the one-line form for the top bar and product page. */
export function SaleCountdown({ endsAt, compact = false }: { endsAt: string; compact?: boolean }) {
  const left = useSecondsLeft(endsAt)
  const days = Math.floor((left ?? 0) / 86_400)
  const units = [
    { label: 'days', value: days },
    { label: 'hours', value: Math.floor((left ?? 0) / 3_600) % 24 },
    { label: 'min', value: Math.floor((left ?? 0) / 60) % 60 },
    { label: 'sec', value: (left ?? 0) % 60 },
  ]
  // role="timer" is silent by default, so screen readers are not read every second.
  if (compact) {
    return (
      <span className="sf-count sf-count--compact" role="timer" aria-label="Time left in the sale">
        {left === null ? '--:--:--' : `${days > 0 ? `${days}d ` : ''}${units.slice(1).map(({ value }) => two(value)).join(':')}`}
      </span>
    )
  }
  return (
    <div className="sf-count" role="timer" aria-label="Time left in the sale">
      {units.map(({ label, value }) => <span key={label}><b>{left === null ? '--' : two(value)}</b><small>{label}</small></span>)}
    </div>
  )
}
