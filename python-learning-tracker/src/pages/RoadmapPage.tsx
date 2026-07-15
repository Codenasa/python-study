import { useLearningDataContext } from '../app/LearningDataProvider'
import { RoadmapView } from '../components/RoadmapView'
import { getCurrentWeek } from '../domain/progress'

export function RoadmapPage() {
  const {
    error,
    loading,
    profile,
    retryPending,
    syncState,
    tasks,
    toggleTask,
  } = useLearningDataContext()

  if (loading) {
    return (
      <section className="learning-page page-state" aria-live="polite">
        <h1>12 周学习路线</h1>
        <p>正在展开学习路线…</p>
      </section>
    )
  }

  if (!profile) {
    return (
      <section className="learning-page page-state">
        <h1>12 周学习路线</h1>
        <p role={error ? 'alert' : undefined}>
          {error ?? '学习路线暂时不可用。'}
        </p>
        {error ? (
          <button type="button" onClick={() => void retryPending()}>
            重试
          </button>
        ) : null}
      </section>
    )
  }

  const completedTaskIds = new Set(
    tasks.filter((task) => task.completed).map((task) => task.taskId),
  )

  return (
    <div className="learning-page roadmap-page">
      <header className="learning-page__header">
        <p className="section-kicker">从语法到作品</p>
        <h1>12 周学习路线</h1>
        <p>沿着每周目标前进，完成 72 个练习和阶段作品。</p>
      </header>
      {error ? <p role="alert">{error}</p> : null}
      <RoadmapView
        currentWeek={getCurrentWeek(profile.learningStartedOn)}
        completedTaskIds={completedTaskIds}
        toggleTask={toggleTask}
        syncState={syncState}
        onRetry={retryPending}
      />
    </div>
  )
}
