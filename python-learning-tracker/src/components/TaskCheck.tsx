import type { CurriculumTask } from '../domain/types'

type TaskCheckProps = {
  task: CurriculumTask
  checked: boolean
  onChange: (nextCompleted: boolean) => void
}

export function TaskCheck({
  task,
  checked,
  onChange,
}: TaskCheckProps) {
  return (
    <label className={checked ? 'task-check is-complete' : 'task-check'}>
      <input
        type="checkbox"
        checked={checked}
        aria-label={task.title}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="task-check__copy">
        <strong>{task.title}</strong>
        <small>{task.detail}</small>
      </span>
      <span className="task-check__day">第 {task.suggestedDay} 天</span>
    </label>
  )
}
