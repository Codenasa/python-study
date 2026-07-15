import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
  completedAt?: string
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

type SessionState = {
  epoch: number
  userId: string | null
}

type SessionSnapshot = {
  epoch: number
  userId: string
}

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

function resourceChanged(
  key: string,
  snapshot: ReadonlyMap<string, number>,
  current: ReadonlyMap<string, number>,
) {
  return (snapshot.get(key) ?? 0) !== (current.get(key) ?? 0)
}

function mergeLoadedResources<T>(
  currentValues: T[],
  loadedValues: T[],
  keyFor: (value: T) => string,
  versionSnapshot: ReadonlyMap<string, number>,
  currentVersions: ReadonlyMap<string, number>,
) {
  const currentByKey = new Map(
    currentValues.map((value) => [keyFor(value), value]),
  )
  const loadedKeys = new Set<string>()
  const merged: T[] = []

  for (const loadedValue of loadedValues) {
    const key = keyFor(loadedValue)
    loadedKeys.add(key)

    if (resourceChanged(key, versionSnapshot, currentVersions)) {
      const currentValue = currentByKey.get(key)
      if (currentValue) {
        merged.push(currentValue)
      }
    } else {
      merged.push(loadedValue)
    }
  }

  for (const currentValue of currentValues) {
    const key = keyFor(currentValue)
    if (
      !loadedKeys.has(key) &&
      resourceChanged(key, versionSnapshot, currentVersions)
    ) {
      merged.push(currentValue)
    }
  }

  return merged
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
  const sessionRef = useRef<SessionState>({ epoch: 0, userId })

  useLayoutEffect(() => {
    if (sessionRef.current.userId === userId) {
      return
    }

    sessionRef.current = {
      epoch: sessionRef.current.epoch + 1,
      userId,
    }
    loadVersionRef.current += 1
    operationVersionsRef.current.clear()
    activeOperationsRef.current.clear()
    pendingOperationsRef.current.clear()
    setLoading(Boolean(userId))
    setError(null)
    setProfile(null)
    setTasks([])
    setProjects([])
    setNotes([])
    setSyncState('idle')
  }, [userId])

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const loadVersion = loadVersionRef.current + 1
    loadVersionRef.current = loadVersion
    const currentSession = sessionRef.current
    const session: SessionSnapshot | null =
      userId && currentSession.userId === userId
        ? {
            epoch: currentSession.epoch,
            userId,
          }
        : null
    const versionSnapshot = new Map(operationVersionsRef.current)
    let cancelled = false

    async function load() {
      await Promise.resolve()

      if (cancelled || !mountedRef.current) {
        return
      }

      if (!userId) {
        operationVersionsRef.current.clear()
        activeOperationsRef.current.clear()
        pendingOperationsRef.current.clear()
        setLoading(false)
        setError(null)
        setProfile(null)
        setTasks([])
        setProjects([])
        setNotes([])
        setSyncState('idle')
        return
      }

      if (!session) {
        return
      }

      setLoading(true)
      setError(null)

      try {
        const data = await repository.loadLearningData(session.userId)

        if (
          cancelled ||
          !mountedRef.current ||
          loadVersionRef.current !== loadVersion ||
          sessionRef.current.epoch !== session.epoch ||
          sessionRef.current.userId !== session.userId
        ) {
          return
        }

        setProfile((current) => {
          if (
            !resourceChanged(
              'profile:learning-start',
              versionSnapshot,
              operationVersionsRef.current,
            )
          ) {
            return data.profile
          }

          return {
            ...data.profile,
            learningStartedOn:
              current?.learningStartedOn ?? data.profile.learningStartedOn,
          }
        })
        setTasks((current) =>
          mergeLoadedResources(
            current,
            data.tasks,
            (task) => `task:${task.taskId}`,
            versionSnapshot,
            operationVersionsRef.current,
          ),
        )
        setProjects((current) =>
          mergeLoadedResources(
            current,
            data.projects,
            (project) => `project:${project.projectId}`,
            versionSnapshot,
            operationVersionsRef.current,
          ),
        )
        setNotes((current) =>
          mergeLoadedResources(
            current,
            data.notes,
            (note) => `note:${note.weekNumber}`,
            versionSnapshot,
            operationVersionsRef.current,
          ),
        )
      } catch (loadError) {
        if (
          cancelled ||
          !mountedRef.current ||
          loadVersionRef.current !== loadVersion ||
          sessionRef.current.epoch !== session.epoch ||
          sessionRef.current.userId !== session.userId
        ) {
          return
        }

        setError(messageFrom(loadError))
      } finally {
        if (
          !cancelled &&
          mountedRef.current &&
          loadVersionRef.current === loadVersion &&
          sessionRef.current.epoch === session.epoch &&
          sessionRef.current.userId === session.userId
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
            completedAt: operation.completed
              ? operation.completedAt ?? updatedAt
              : null,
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
            : {
                displayName: null,
                learningStartedOn: operation.learningStartedOn,
              },
        )
        break
    }
  }

  async function persist(
    operation: PendingOperation,
    session: SessionSnapshot,
  ) {
    switch (operation.kind) {
      case 'task':
        if (operation.completed) {
          return {
            kind: 'task',
            value: await repository.saveTaskProgress(
              session.userId,
              operation.taskId,
              true,
              operation.completedAt,
            ),
          } satisfies PersistedOperation
        }

        return {
          kind: 'task',
          value: await repository.saveTaskProgress(
            session.userId,
            operation.taskId,
            false,
          ),
        } satisfies PersistedOperation
      case 'project':
        return {
          kind: 'project',
          value: await repository.saveProjectProgress(session.userId, {
            projectId: operation.projectId,
            status: operation.status,
            note: operation.note,
          }),
        } satisfies PersistedOperation
      case 'note':
        return {
          kind: 'note',
          value: await repository.saveWeeklyNote(
            session.userId,
            operation.weekNumber,
            operation.content,
          ),
        } satisfies PersistedOperation
      case 'profile':
        return {
          kind: 'profile',
          value: await repository.updateLearningStart(
            session.userId,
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

  function captureSession(): SessionSnapshot | null {
    const session = sessionRef.current
    if (!userId || session.userId !== userId) {
      return null
    }

    return { epoch: session.epoch, userId }
  }

  function isCurrentSession(session: SessionSnapshot) {
    return (
      mountedRef.current &&
      sessionRef.current.epoch === session.epoch &&
      sessionRef.current.userId === session.userId
    )
  }

  function refreshSyncState(session: SessionSnapshot) {
    if (!isCurrentSession(session)) {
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
    session = captureSession(),
  ) {
    if (!session || !isCurrentSession(session)) {
      return false
    }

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
      refreshSyncState(session)
    }

    try {
      const persisted = await persist(operation, session)

      if (
        !isCurrentSession(session) ||
        operationVersionsRef.current.get(operation.key) !== version
      ) {
        return false
      }

      applyPersisted(persisted)
      activeOperationsRef.current.delete(operation.key)
      pendingOperationsRef.current.delete(operation.key)
      if (pendingOperationsRef.current.size === 0) {
        setError(null)
      }
      refreshSyncState(session)
      return true
    } catch (saveError) {
      if (
        !isCurrentSession(session) ||
        operationVersionsRef.current.get(operation.key) !== version
      ) {
        return false
      }

      activeOperationsRef.current.delete(operation.key)
      pendingOperationsRef.current.set(operation.key, operation)
      setError(messageFrom(saveError))
      setSyncState('error')
      return false
    }
  }

  function toggleTask(taskId: string, completed: boolean) {
    return execute(
      {
        kind: 'task',
        key: `task:${taskId}`,
        taskId,
        completed,
        completedAt: completed ? new Date().toISOString() : undefined,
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
    const session = captureSession()
    if (!session || !isCurrentSession(session)) {
      return
    }

    const pending = [...pendingOperationsRef.current.values()]
    await Promise.all(
      pending.map((operation) => execute(operation, false, session)),
    )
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
