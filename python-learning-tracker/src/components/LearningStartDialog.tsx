import { type FormEvent, useState } from 'react'

type LearningStartDialogProps = {
  open: boolean
  initialDate: string
  onClose: () => void
  onSave: (date: string) => Promise<boolean>
}

function isValidDate(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) return false

  const [, year, month, day] = match
  const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))

  return (
    parsed.getUTCFullYear() === Number(year) &&
    parsed.getUTCMonth() === Number(month) - 1 &&
    parsed.getUTCDate() === Number(day)
  )
}

export function LearningStartDialog({
  open,
  initialDate,
  onClose,
  onSave,
}: LearningStartDialogProps) {
  const [date, setDate] = useState(initialDate)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (!open) {
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isValidDate(date)) {
      setError('请输入有效日期。')
      return
    }

    setError(null)
    setSaving(true)

    try {
      const saved = await onSave(date)
      if (saved) {
        onClose()
      } else {
        setError('起始日保存失败，请稍后重试。')
      }
    } catch {
      setError('起始日保存失败，请稍后重试。')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="learning-start-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="learning-start-title"
    >
      <div className="learning-start-dialog__panel">
        <header>
          <p className="section-kicker">学习设置</p>
          <h2 id="learning-start-title">设置学习起始日</h2>
          <p>课程周次和今天的建议任务会从这个日期重新计算。</p>
        </header>

        <form noValidate onSubmit={(event) => void handleSubmit(event)}>
          <label htmlFor="learning-start-date">学习起始日</label>
          <input
            id="learning-start-date"
            type="date"
            value={date}
            disabled={saving}
            onChange={(event) => setDate(event.target.value)}
          />

          {error ? <p role="alert">{error}</p> : null}

          <div className="learning-start-dialog__actions">
            <button type="button" disabled={saving} onClick={onClose}>
              取消
            </button>
            <button type="submit" disabled={saving}>
              {saving ? '正在保存…' : '保存起始日'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
