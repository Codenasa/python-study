import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react'
import { useLearningDataContext } from '../app/LearningDataProvider'
import { SyncStatus } from '../components/SyncStatus'
import { learningProjects } from '../data/curriculum'
import type {
  LearningProject,
  ProjectProgress,
  ProjectStatus,
} from '../domain/types'

type ProjectEditorProps = {
  project: LearningProject
  progress?: ProjectProgress
  updateProject: (
    projectId: string,
    status: ProjectStatus,
    note: string,
  ) => Promise<boolean>
}

const statusLabels: Record<ProjectStatus, string> = {
  not_started: '未开始',
  in_progress: '进行中',
  completed: '已完成',
}

function ProjectEditor({
  project,
  progress,
  updateProject,
}: ProjectEditorProps) {
  const [status, setStatus] = useState<ProjectStatus>(
    progress?.status ?? 'not_started',
  )
  const [note, setNote] = useState(progress?.note ?? '')
  const statusRef = useRef(status)
  const noteRef = useRef(note)
  const submittedNoteRef = useRef(progress?.note ?? '')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function cancelPendingSave() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function save(nextStatus: ProjectStatus, nextNote: string) {
    submittedNoteRef.current = nextNote
    void updateProject(project.id, nextStatus, nextNote)
  }

  function flushNote() {
    cancelPendingSave()
    const nextNote = noteRef.current
    if (nextNote !== submittedNoteRef.current) {
      save(statusRef.current, nextNote)
    }
  }

  const flushOnExit = useEffectEvent(() => {
    flushNote()
  })

  useEffect(() => {
    function handlePageHide() {
      flushOnExit()
    }

    window.addEventListener('pagehide', handlePageHide)
    return () => {
      window.removeEventListener('pagehide', handlePageHide)
      flushOnExit()
    }
  }, [])

  function scheduleSave() {
    cancelPendingSave()
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      flushNote()
    }, 500)
  }

  return (
    <article className="project-milestone">
      <header>
        <span>{project.phase}</span>
        <h2>{project.title}</h2>
        <p>{project.description}</p>
      </header>

      <p className="project-milestone__options">
        可选方向：{project.options.join(' / ')}
      </p>

      <label htmlFor={`project-status-${project.id}`}>
        {project.title}状态
      </label>
      <select
        id={`project-status-${project.id}`}
        value={status}
        onChange={(event) => {
          const nextStatus = event.target.value as ProjectStatus
          cancelPendingSave()
          save(nextStatus, noteRef.current)
          statusRef.current = nextStatus
          setStatus(nextStatus)
        }}
      >
        {(Object.keys(statusLabels) as ProjectStatus[]).map((value) => (
          <option key={value} value={value}>
            {statusLabels[value]}
          </option>
        ))}
      </select>

      <label htmlFor={`project-note-${project.id}`}>
        {project.title}说明
      </label>
      <textarea
        id={`project-note-${project.id}`}
        rows={4}
        value={note}
        placeholder="记录选题、下一步或项目链接。"
        onChange={(event) => {
          const nextNote = event.target.value
          noteRef.current = nextNote
          setNote(nextNote)
          scheduleSave()
        }}
      />
    </article>
  )
}

export function ProjectsPage() {
  const {
    error,
    loading,
    profile,
    projects,
    retryPending,
    syncState,
    updateProject,
  } = useLearningDataContext()

  if (loading) {
    return (
      <section className="learning-page page-state" aria-live="polite">
        <h1>阶段项目</h1>
        <p>正在整理项目里程碑…</p>
      </section>
    )
  }

  if (!profile) {
    return (
      <section className="learning-page page-state">
        <h1>阶段项目</h1>
        <p role={error ? 'alert' : undefined}>
          {error ?? '项目记录暂时不可用。'}
        </p>
        {error ? (
          <button type="button" onClick={() => void retryPending()}>
            重试
          </button>
        ) : null}
      </section>
    )
  }

  return (
    <div className="learning-page projects-page">
      <header className="learning-page__header">
        <p className="section-kicker">把练习变成作品</p>
        <h1>阶段项目</h1>
        <p>四个里程碑贯穿十二周，留下可以运行和展示的成果。</p>
        <SyncStatus state={syncState} onRetry={retryPending} />
      </header>

      {error ? <p role="alert">{error}</p> : null}

      <ol className="projects-list">
        {learningProjects.map((project) => (
          <li key={project.id}>
            <ProjectEditor
              project={project}
              progress={projects.find(
                (progress) => progress.projectId === project.id,
              )}
              updateProject={updateProject}
            />
          </li>
        ))}
      </ol>
    </div>
  )
}
