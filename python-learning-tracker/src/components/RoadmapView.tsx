import { useState } from 'react'
import { curriculum } from '../data/curriculum'
import { calculateCompletion } from '../domain/progress'
import type { SyncState } from '../app/useLearningData'
import { SyncStatus } from './SyncStatus'
import { TaskCheck } from './TaskCheck'
import { WeekRail } from './WeekRail'

type RoadmapViewProps = {
  currentWeek: number
  completedTaskIds: Set<string>
  toggleTask: (
    taskId: string,
    nextCompleted: boolean,
  ) => Promise<boolean>
  syncState: SyncState
  onRetry?: () => void | Promise<void>
}

export function RoadmapView({
  currentWeek,
  completedTaskIds,
  toggleTask,
  syncState,
  onRetry = () => undefined,
}: RoadmapViewProps) {
  const [expandedWeeks, setExpandedWeeks] = useState(
    () => new Set([currentWeek]),
  )

  function toggleWeek(weekNumber: number) {
    setExpandedWeeks((current) => {
      const next = new Set(current)
      if (next.has(weekNumber)) {
        next.delete(weekNumber)
      } else {
        next.add(weekNumber)
      }
      return next
    })
  }

  return (
    <div className="roadmap-view">
      <div className="roadmap-view__sync">
        <SyncStatus state={syncState} onRetry={onRetry} />
      </div>

      <WeekRail>
        {curriculum.map((week) => {
          const expanded = expandedWeeks.has(week.number)
          const progress = calculateCompletion(
            week.tasks.map((task) => task.id),
            completedTaskIds,
          )
          const detailsId = `roadmap-week-${week.number}`

          return (
            <li
              key={week.number}
              className={[
                'week-rail__item',
                week.number === currentWeek ? 'is-current' : '',
                expanded ? 'is-expanded' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className="week-rail__marker" aria-hidden="true">
                {week.number}
              </span>
              <article className="roadmap-week">
                <button
                  className="roadmap-week__toggle"
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={detailsId}
                  onClick={() => toggleWeek(week.number)}
                >
                  <span>
                    第 {week.number} 周 · {week.phase}
                  </span>
                  <strong>{week.title}</strong>
                  <span>{progress}% 完成</span>
                </button>

                <div className="roadmap-week__summary">
                  <p>
                    <strong>本周目标</strong>
                    {week.goal}
                  </p>
                  <p>
                    <strong>完成作品</strong>
                    {week.outcome}
                  </p>
                </div>

                {expanded ? (
                  <div
                    className="roadmap-week__tasks"
                    id={detailsId}
                    aria-label={`第 ${week.number} 周任务`}
                  >
                    {week.tasks.map((task) => (
                      <TaskCheck
                        key={task.id}
                        task={task}
                        checked={completedTaskIds.has(task.id)}
                        onChange={(nextCompleted) =>
                          void toggleTask(task.id, nextCompleted)
                        }
                      />
                    ))}
                  </div>
                ) : null}
              </article>
            </li>
          )
        })}
      </WeekRail>
    </div>
  )
}
