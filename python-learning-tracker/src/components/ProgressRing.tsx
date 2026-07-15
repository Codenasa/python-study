import type { CSSProperties } from 'react'

type ProgressRingProps = {
  value: number
  label: string
}

export function ProgressRing({ value, label }: ProgressRingProps) {
  const normalizedValue = Math.min(100, Math.max(0, Math.round(value)))

  return (
    <div
      className="progress-ring"
      role="progressbar"
      aria-label={`${label} ${normalizedValue}%`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={normalizedValue}
      data-progress={normalizedValue}
      style={
        {
          '--ring-progress': `${normalizedValue}%`,
        } as CSSProperties
      }
    >
      <strong className="progress-ring__value">{normalizedValue}%</strong>
      <span className="progress-ring__label">{label}</span>
    </div>
  )
}
