import type { ReactNode } from 'react'

type WeekRailProps = {
  children: ReactNode
}

export function WeekRail({ children }: WeekRailProps) {
  return (
    <ol className="week-rail" aria-label="12 周学习路线">
      {children}
    </ol>
  )
}
