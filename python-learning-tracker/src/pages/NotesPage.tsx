import { useSearchParams } from 'react-router-dom'
import { useLearningDataContext } from '../app/LearningDataProvider'
import { NotesEditor } from '../components/NotesEditor'
import { getCurrentWeek } from '../domain/progress'

function requestedWeek(value: string | null, fallback: number) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 12
    ? parsed
    : fallback
}

export function NotesPage() {
  const {
    error,
    loading,
    notes,
    profile,
    retryPending,
    syncState,
    updateNote,
  } = useLearningDataContext()
  const [searchParams] = useSearchParams()

  if (loading) {
    return (
      <section className="learning-page page-state" aria-live="polite">
        <h1>每周学习笔记</h1>
        <p>正在打开笔记本…</p>
      </section>
    )
  }

  if (!profile) {
    return (
      <section className="learning-page page-state">
        <h1>每周学习笔记</h1>
        <p role={error ? 'alert' : undefined}>
          {error ?? '笔记暂时不可用。'}
        </p>
        {error ? (
          <button type="button" onClick={() => void retryPending()}>
            重试
          </button>
        ) : null}
      </section>
    )
  }

  const currentWeek = getCurrentWeek(profile.learningStartedOn)
  const initialWeek = requestedWeek(searchParams.get('week'), currentWeek)

  return (
    <div className="learning-page notes-page">
      <header className="learning-page__header">
        <p className="section-kicker">理解留下来，进步才看得见</p>
        <h1>每周学习笔记</h1>
        <p>每周写下新理解、卡点和下一步练习，内容会自动保存。</p>
      </header>
      {error ? <p role="alert">{error}</p> : null}
      <NotesEditor
        initialWeek={initialWeek}
        notes={notes}
        updateNote={updateNote}
        syncState={syncState}
        onRetry={retryPending}
      />
    </div>
  )
}
