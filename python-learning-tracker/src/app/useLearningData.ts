import { useEffect, useRef, useState } from 'react'
import type {
  Profile,
  ProjectProgress,
  ProjectStatus,
  TaskProgress,
  WeeklyNote,
} from '../domain/types'
import learningRepository, {
  type LearningRepository,
} from '../lib/learningRepository'

export type SyncState = 'idle' | 'saving' | 'saved' | 'error'

export type UseLearningDataOptions = {
  userId: string | null
  repository?: LearningRepository
}

type TaskOperation = {
  kind: 'task'
  key: string
  taskId: string
  completed: boolean
}

type ProjectOperation = {
  kind: 'project'
  key: string
  projectId: string
  status: ProjectStatus
  note: string
}

type NoteOperation = {
  kind: 'note'
  key: string
  weekNumber: number
  content: string
}

type ProfileOperation = {
  kind: 'profile'
  key: string
  learningStartedOn: string
}

type PendingOperation =
  | TaskOperation
  | ProjectOperation
  | NoteOperation
  | ProfileOperation

type PersistedOperation =
  | { kind: 'task'; value: TaskProgress }
  | { kind: 'project'; value: ProjectProgress }
  | { kind: 'note'; value: WeeklyNote }
  | { kind: 'profile'; value: Profile }

function messageFrom(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }

  return '保存学习进度失败，请稍后重试。'
}

function replaceTask(tasks: TaskProgress[], value: TaskProgress) {
  const exists = tasks.some((task) => task.taskId === value.taskId)
  return exists
    ? tasks.map((task) => (task.taskId === value.taskId ? value : task))
    : [...tasks, value]
}

function replaceProject(
  projects: ProjectProgress[],
  value: ProjectProgress,
) {
  const exists = projects.some(
    (project) => project.projectId === value.projectId,
  )
  return exists
    ? projects.map((project) =>
        project.projectId === value.projectId ? value : project,
      )
    : [...projects, value]
}

function replaceNote(notes: WeeklyNote[], value: WeeklyNote) {
  const exists = notes.some((note) => note.weekNumber === value.weekNumber)
  return exists
    ? notes.map((note) =>
        note.weekNumber === value.weekNumber ? value : note,
      )
    : [...notes, value]
}

export function useLearningData({
  userId,
  repository = learningRepository,
}: UseLearningDataOptions) {
  const [loading, setLoading] = useState(Boolean(userId))
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [tasks, setTasks] = useState<TaskProgress[]>([])
  const [projects, setProjects] = useState<ProjectProgress[]>([])
  const [notes, setNotes] = useState<WeeklyNote[]>([])
  const [syncState, setSyncState] = useState<SyncState>('idle')
  const mountedRef = useRef(true)
  const loadVersionRef = useRef(0)
  const operationVersionsRef = useRef(new Map<string, number>())
  const activeOperationsRef = useRef(new Map<string, number>())
  const pendingOperationsRef = useRef(new Map<string, PendingOperation>())

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const loadVersion = loadVersionRef.current + 1
    loadVersionRef.current = loadVersion
    let cancelled = false

    async function load() {
      await Promise.resolve()

      if (cancelled || !mountedRef.current) {
        return
      }

      if (!userId) {
        setLoading(false)
        setError(null)
        setProfile(null)
        setTasks([])
        setProjects([])
        setNotes([])
        setSyncState('idle')
        return
      }

      setLoading(true)
      setError(null)

      try {
        const data = await repository.loadLearningData(userId)

        if (
          cancelled ||
          !mountedRef.current ||
          loadVersionRef.current !== loadVersion
        ) {
          return
        }

        setProfile(data.profile)
        setTasks(data.tasks)
        setProjects(data.projects)
        setNotes(data.notes)
      } catch (loadError) {
        if (
          cancelled ||
          !mountedRef.current ||
          loadVersionRef.current !== loadVersion
        ) {
          return
        }

        setError(messageFrom(loadError))
      } finally {
        if (
          !cancelled &&
          mountedRef.current &&
          loadVersionRef.current === loadVersion
        ) {
          setLoading(false)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [repository, userId])

  function applyOptimistic(operation: PendingOperation) {
    const updatedAt = new Date().toISOString()

    switch (operation.kind) {
      case 'task':
        setTasks((current) =>
          replaceTask(current, {
            taskId: operation.taskId,
            completed: operation.completed,
            completedAt: operation.completed ? updatedAt : null,
            updatedAt,
          }),
        )
        break
      case 'project':
        setProjects((current) =>
          replaceProject(current, {
            projectId: operation.projectId,
            status: operation.status,
            note: operation.note,
            updatedAt,
          }),
        )
        break
      case 'note':
        setNotes((current) =>
          replaceNote(current, {
            weekNumber: operation.weekNumber,
            content: operation.content,
            updatedAt,
          }),
        )
        break
      case 'profile':
        setProfile((current) =>
          current
            ? {
                ...current,
                learningStartedOn: operation.learningStartedOn,
              }
            : current,
        )
        break
    }
  }

  async function persist(operation: PendingOperation) {
    if (!userId) {
      throw new Error('用户未登录，无法保存学习进度。')
    }

    switch (operation.kind) {
      case 'task':
        return {
          kind: 'task',
          value: await repository.saveTaskProgress(
            userId,
            operation.taskId,
            operation.completed,
          ),
        } satisfies PersistedOperation
      case 'project':
        return {
          kind: 'project',
          value: await repository.saveProjectProgress(userId, {
            projectId: operation.projectId,
            status: operation.status,
            note: operation.note,
          }),
        } satisfies PersistedOperation
      case 'note':
        return {
          kind: 'note',
          value: await repository.saveWeeklyNote(
            userId,
            operation.weekNumber,
            operation.content,
          ),
        } satisfies PersistedOperation
      case 'profile':
        return {
          kind: 'profile',
          value: await repository.updateLearningStart(
            userId,
            operation.learningStartedOn,
          ),
        } satisfies PersistedOperation
    }
  }

  function applyPersisted(result: PersistedOperation) {
    switch (result.kind) {
      case 'task':
        setTasks((current) => replaceTask(current, result.value))
        break
      case 'project':
        setProjects((current) => replaceProject(current, result.value))
        break
      case 'note':
        setNotes((current) => replaceNote(current, result.value))
        break
      case 'profile':
        setProfile(result.value)
        break
    }
  }

  function refreshSyncState() {
    if (!mountedRef.current) {
      return
    }

    if (pendingOperationsRef.current.size > 0) {
      setSyncState('error')
      return
    }

    if (activeOperationsRef.current.size > 0) {
      setSyncState('saving')
      return
    }

    setSyncState('saved')
  }

  async function execute(
    operation: PendingOperation,
    optimistic: boolean,
  ) {
    const version =
      (operationVersionsRef.current.get(operation.key) ?? 0) + 1
    operationVersionsRef.current.set(operation.key, version)
    activeOperationsRef.current.set(operation.key, version)
    pendingOperationsRef.current.delete(operation.key)

    if (mountedRef.current) {
      if (optimistic) {
        applyOptimistic(operation)
      }
      if (pendingOperationsRef.current.size === 0) {
        setError(null)
      }
      refreshSyncState()
    }

    try {
      const persisted = await persist(operation)

      if (
        !mountedRef.current ||
        operationVersionsRef.current.get(operation.key) !== version
      ) {
        return
      }

      applyPersisted(persisted)
      activeOperationsRef.current.delete(operation.key)
      pendingOperationsRef.current.delete(operation.key)
      if (pendingOperationsRef.current.size === 0) {
        setError(null)
      }
      refreshSyncState()
    } catch (saveError) {
      if (
        !mountedRef.current ||
        operationVersionsRef.current.get(operation.key) !== version
      ) {
        return
      }

      activeOperationsRef.current.delete(operation.key)
      pendingOperationsRef.current.set(operation.key, operation)
      setError(messageFrom(saveError))
      setSyncState('error')
    }
  }

  function toggleTask(taskId: string, completed: boolean) {
    return execute(
      {
        kind: 'task',
        key: `task:${taskId}`,
        taskId,
        completed,
      },
      true,
    )
  }

  function updateProject(
    projectId: string,
    status: ProjectStatus,
    note: string,
  ) {
    return execute(
      {
        kind: 'project',
        key: `project:${projectId}`,
        projectId,
        status,
        note,
      },
      true,
    )
  }

  function updateNote(weekNumber: number, content: string) {
    return execute(
      {
        kind: 'note',
        key: `note:${weekNumber}`,
        weekNumber,
        content,
      },
      true,
    )
  }

  function updateLearningStart(learningStartedOn: string) {
    return execute(
      {
        kind: 'profile',
        key: 'profile:learning-start',
        learningStartedOn,
      },
      true,
    )
  }

  async function retryPending() {
    const pending = [...pendingOperationsRef.current.values()]
    await Promise.all(pending.map((operation) => execute(operation, false)))
  }

  return {
    loading,
    error,
    profile,
    tasks,
    projects,
    notes,
    syncState,
    toggleTask,
    updateProject,
    updateNote,
    updateLearningStart,
    retryPending,
  }
}
