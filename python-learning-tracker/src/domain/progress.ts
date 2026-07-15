const DAY_MS = 24 * 60 * 60 * 1000

function localDayNumber(date: Date) {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  )
}

function dateStringDayNumber(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS)
}

function dayDistance(startDate: string, now: Date) {
  return Math.max(0, localDayNumber(now) - dateStringDayNumber(startDate))
}

export function calculateCompletion(
  taskIds: string[],
  completedIds: Set<string>,
) {
  if (taskIds.length === 0) return 0

  const completed = taskIds.filter((id) => completedIds.has(id)).length
  return Math.round((completed / taskIds.length) * 100)
}

export function getCurrentWeek(startDate: string, now = new Date()) {
  return Math.min(12, Math.floor(dayDistance(startDate, now) / 7) + 1)
}

export function getSuggestedDay(
  startDate: string,
  now = new Date(),
): 1 | 2 | 3 | 4 | 5 | 6 | null {
  const day = (dayDistance(startDate, now) % 7) + 1
  return day <= 6 ? (day as 1 | 2 | 3 | 4 | 5 | 6) : null
}
