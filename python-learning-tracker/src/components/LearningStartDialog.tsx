import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'

type LearningStartDialogProps = {
  open: boolean
  initialDate: string
  onClose: () => void
  onSave: (date: string) => Promise<boolean>
}

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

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
  const dialogRef = useRef<HTMLDivElement>(null)
  const dateInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null

    dateInputRef.current?.focus()

    return () => {
      if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    }
  }, [open])

  if (!open) {
    return null
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && !saving) {
      event.preventDefault()
      onClose()
      return
    }

    if (event.key !== 'Tab') {
      return
    }

    const focusableElements = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? [],
    )
    const firstElement = focusableElements[0]
    const lastElement = focusableElements.at(-1)
    const activeElement = document.activeElement

    if (!firstElement || !lastElement) {
      event.preventDefault()
      return
    }

    if (!dialogRef.current?.contains(activeElement)) {
      event.preventDefault()
      firstElement.focus()
      return
    }

    if (event.shiftKey && activeElement === firstElement) {
      event.preventDefault()
      lastElement.focus()
    } else if (!event.shiftKey && activeElement === lastElement) {
      event.preventDefault()
      firstElement.focus()
    }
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
      ref={dialogRef}
      className="learning-start-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="learning-start-title"
      onKeyDown={handleKeyDown}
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
            ref={dateInputRef}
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
