import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLearningDataContext } from '../app/LearningDataProvider'
import { LearningStartDialog } from '../components/LearningStartDialog'
import { ProgressRing } from '../components/ProgressRing'
import { TaskCheck } from '../components/TaskCheck'
import {
  allTaskIds,
  getWeek,
} from '../data/curriculum'
import {
  calculateCompletion,
  getCurrentWeek,
  getSuggestedDay,
} from '../domain/progress'

export function DashboardPage() {
  const {
    error,
    loading,
    notes,
    profile,
    projects,
    retryPending,
    tasks,
    toggleTask,
    updateLearningStart,
  } = useLearningDataContext()
  const [dialogOpen, setDialogOpen] = useState(false)

  if (loading) {
    return (
      <section className="learning-page page-state" aria-live="polite">
        <h1>学习总览</h1>
        <p>正在加载你的学习手册…</p>
      </section>
    )
  }

  if (!profile) {
    return (
      <section className="learning-page page-state">
        <h1>学习总览</h1>
        <p role={error ? 'alert' : undefined}>
          {error ?? '尚未找到学习档案，请稍后再试。'}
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
  const currentWeek = getCurrentWeek(profile.learningStartedOn)
  const week = getWeek(currentWeek)
  const overallProgress = calculateCompletion(allTaskIds, completedTaskIds)
  const weekProgress = week
    ? calculateCompletion(
        week.tasks.map((task) => task.id),
        completedTaskIds,
      )
    : 0
  const suggestedDay = getSuggestedDay(profile.learningStartedOn)
  const suggestedTask = week?.tasks.find(
    (task) => task.suggestedDay === suggestedDay,
  )
  const completedProjects = projects.filter(
    (project) => project.status === 'completed',
  ).length
  const recentNote = [...notes]
    .filter((note) => note.content.trim())
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0]

  return (
    <div className="learning-page dashboard-page">
      <header className="dashboard-page__header">
        <div>
          <p className="section-kicker">今天的学习页</p>
          <h1>学习总览</h1>
          <p>
            {profile.displayName ? `${profile.displayName}，` : ''}
            先完成今天的一小步，再把收获写进手册。
          </p>
        </div>
        <button type="button" onClick={() => setDialogOpen(true)}>
          设置学习起始日
        </button>
      </header>

      {error ? (
        <p className="learning-page__error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="dashboard-progress" aria-labelledby="overall-title">
        <div>
          <p className="section-kicker">全程进度</p>
          <h2 id="overall-title">72 项练习，逐页完成</h2>
          <p>已完成 {completedTaskIds.size} / {allTaskIds.length} 项</p>
        </div>
        <ProgressRing value={overallProgress} label="总学习进度" />
      </section>

      <section className="dashboard-week" aria-labelledby="week-title">
        <div className="dashboard-week__number">
          <span>当前章节</span>
          <strong>第 {currentWeek} 周</strong>
        </div>
        <div>
          <p className="section-kicker">{week?.phase}</p>
          <h2 id="week-title">{week?.title}</h2>
          <p>{week?.goal}</p>
          <p>本周进度 {weekProgress}%</p>
        </div>
        <Link to="/roadmap">打开本周路线</Link>
      </section>

      <section className="dashboard-today" aria-labelledby="today-title">
        <p className="section-kicker">今日建议</p>
        <h2 id="today-title">今天学什么</h2>
        {suggestedTask ? (
          <TaskCheck
            task={suggestedTask}
            checked={completedTaskIds.has(suggestedTask.id)}
            onChange={(nextCompleted) =>
              void toggleTask(suggestedTask.id, nextCompleted)
            }
          />
        ) : (
          <div className="dashboard-today__review">
            <strong>今天是复盘日</strong>
            <p>回看本周代码和笔记，修正一个还不够熟练的地方。</p>
            <Link to={`/notes?week=${currentWeek}`}>写下本周复盘</Link>
          </div>
        )}
      </section>

      <section className="dashboard-stats" aria-label="学习成果">
        <div>
          <strong>{completedTaskIds.size}</strong>
          <span>已完成任务</span>
        </div>
        <div>
          <strong>{completedProjects}</strong>
          <span>已完成项目</span>
        </div>
        <div>
          {recentNote ? (
            <Link to={`/notes?week=${recentNote.weekNumber}`}>
              第 {recentNote.weekNumber} 周笔记
            </Link>
          ) : (
            <Link to={`/notes?week=${currentWeek}`}>开始第一篇笔记</Link>
          )}
          <span>最近笔记</span>
        </div>
      </section>

      {dialogOpen ? (
        <LearningStartDialog
          open
          initialDate={profile.learningStartedOn}
          onClose={() => setDialogOpen(false)}
          onSave={updateLearningStart}
        />
      ) : null}
    </div>
  )
}
