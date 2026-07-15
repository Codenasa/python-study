import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type {
  Profile,
  ProjectProgress,
  TaskProgress,
  WeeklyNote,
} from '../domain/types'
import type {
  LearningData,
  LearningRepository,
} from '../lib/learningRepository'
import { useLearningData } from './useLearningData'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, resolve, reject }
}

const initialData: LearningData = {
  profile: {
    displayName: '小林',
    learningStartedOn: '2026-07-15',
  },
  tasks: [
    {
      taskId: 'w1-d1',
      completed: false,
      completedAt: null,
      updatedAt: '2026-07-15T08:00:00Z',
    },
  ],
  projects: [],
  notes: [],
}

const userBData: LearningData = {
  profile: {
    displayName: '用户 B',
    learningStartedOn: '2026-08-01',
  },
  tasks: [
    {
      taskId: 'w1-d1',
      completed: false,
      completedAt: null,
      updatedAt: '2026-08-01T08:00:00Z',
    },
  ],
  projects: [],
  notes: [],
}

function createFakeRepository(
  overrides: Partial<LearningRepository> = {},
): LearningRepository {
  return {
    loadLearningData: vi.fn().mockResolvedValue(initialData),
    saveTaskProgress: vi.fn(),
    saveProjectProgress: vi.fn(),
    saveWeeklyNote: vi.fn(),
    updateLearningStart: vi.fn(),
    ...overrides,
  }
}

async function renderLoadedHook(repository: LearningRepository) {
  const hook = renderHook(() =>
    useLearningData({ userId: 'user-1', repository }),
  )

  await waitFor(() => {
    expect(hook.result.current.loading).toBe(false)
  })

  return hook
}

describe('useLearningData', () => {
  it('loads the current user learning data once', async () => {
    const repository = createFakeRepository()
    const { result, rerender } = await renderLoadedHook(repository)

    expect(repository.loadLearningData).toHaveBeenCalledTimes(1)
    expect(repository.loadLearningData).toHaveBeenCalledWith('user-1')
    expect(result.current.profile).toEqual(initialData.profile)
    expect(result.current.tasks).toEqual(initialData.tasks)
    expect(result.current.projects).toEqual([])
    expect(result.current.notes).toEqual([])
    expect(result.current.error).toBeNull()
    expect(result.current.syncState).toBe('idle')

    rerender()
    expect(repository.loadLearningData).toHaveBeenCalledTimes(1)
  })

  it('updates a task immediately and replaces it with the saved row', async () => {
    const save = deferred<TaskProgress>()
    const repository = createFakeRepository({
      saveTaskProgress: vi.fn(() => save.promise),
    })
    const { result } = await renderLoadedHook(repository)

    act(() => {
      void result.current.toggleTask('w1-d1', true)
    })

    expect(result.current.tasks[0]).toMatchObject({
      taskId: 'w1-d1',
      completed: true,
    })
    expect(result.current.tasks[0]?.completedAt).not.toBeNull()
    expect(result.current.syncState).toBe('saving')

    await act(async () => {
      save.resolve({
        taskId: 'w1-d1',
        completed: true,
        completedAt: '2026-07-15T09:00:00Z',
        updatedAt: '2026-07-15T09:00:01Z',
      })
      await save.promise
    })

    expect(result.current.tasks[0]).toEqual({
      taskId: 'w1-d1',
      completed: true,
      completedAt: '2026-07-15T09:00:00Z',
      updatedAt: '2026-07-15T09:00:01Z',
    })
    expect(result.current.syncState).toBe('saved')
  })

  it('keeps the optimistic task value and exposes an error after saving fails', async () => {
    const repository = createFakeRepository({
      saveTaskProgress: vi
        .fn()
        .mockRejectedValue(new Error('网络连接已断开')),
    })
    const { result } = await renderLoadedHook(repository)

    act(() => {
      void result.current.toggleTask('w1-d1', true)
    })

    expect(result.current.tasks[0]?.completed).toBe(true)

    await waitFor(() => {
      expect(result.current.syncState).toBe('error')
    })
    expect(result.current.tasks[0]?.completed).toBe(true)
    expect(result.current.error).toBe('网络连接已断开')
  })

  it('retries only the latest failed operation for a resource and clears it', async () => {
    const savedTask: TaskProgress = {
      taskId: 'w1-d1',
      completed: false,
      completedAt: null,
      updatedAt: '2026-07-15T10:00:00Z',
    }
    const saveTaskProgress = vi
      .fn()
      .mockRejectedValueOnce(new Error('第一次失败'))
      .mockRejectedValueOnce(new Error('第二次失败'))
      .mockResolvedValueOnce(savedTask)
    const repository = createFakeRepository({ saveTaskProgress })
    const { result } = await renderLoadedHook(repository)

    act(() => {
      void result.current.toggleTask('w1-d1', true)
    })
    await waitFor(() => {
      expect(result.current.syncState).toBe('error')
    })

    act(() => {
      void result.current.toggleTask('w1-d1', false)
    })
    await waitFor(() => {
      expect(saveTaskProgress).toHaveBeenCalledTimes(2)
      expect(result.current.syncState).toBe('error')
    })

    await act(async () => {
      await result.current.retryPending()
    })

    expect(saveTaskProgress).toHaveBeenCalledTimes(3)
    expect(saveTaskProgress).toHaveBeenLastCalledWith(
      'user-1',
      'w1-d1',
      false,
    )
    expect(result.current.tasks[0]).toEqual(savedTask)
    expect(result.current.error).toBeNull()
    expect(result.current.syncState).toBe('saved')

    await act(async () => {
      await result.current.retryPending()
    })
    expect(saveTaskProgress).toHaveBeenCalledTimes(3)
  })

  it('reuses the original completedAt when retrying a failed completion', async () => {
    let attempts = 0
    const saveTaskProgress = vi.fn(
      (
        userId: string,
        taskId: string,
        completed: boolean,
        completedAt?: string,
      ): Promise<TaskProgress> => {
        void userId
        attempts += 1
        if (attempts === 1) {
          return Promise.reject(new Error('第一次保存失败'))
        }

        return Promise.resolve({
          taskId,
          completed,
          completedAt: completedAt ?? null,
          updatedAt: '2026-07-15T09:00:01Z',
        })
      },
    )
    const repository = createFakeRepository({ saveTaskProgress })
    const { result } = await renderLoadedHook(repository)

    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2026-07-15T09:00:00Z'))
      await act(async () => {
        await result.current.toggleTask('w1-d1', true)
      })

      expect(result.current.syncState).toBe('error')
      const completedAt = saveTaskProgress.mock.calls[0]?.[3]
      expect(completedAt).toBe('2026-07-15T09:00:00.000Z')

      vi.setSystemTime(new Date('2026-07-15T09:05:00Z'))
      await act(async () => {
        await result.current.retryPending()
      })

      expect(saveTaskProgress).toHaveBeenNthCalledWith(
        1,
        'user-1',
        'w1-d1',
        true,
        completedAt,
      )
      expect(saveTaskProgress).toHaveBeenNthCalledWith(
        2,
        'user-1',
        'w1-d1',
        true,
        completedAt,
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not let an older task response overwrite the latest toggle', async () => {
    const firstSave = deferred<TaskProgress>()
    const secondSave = deferred<TaskProgress>()
    const saveTaskProgress = vi
      .fn()
      .mockImplementationOnce(() => firstSave.promise)
      .mockImplementationOnce(() => secondSave.promise)
    const repository = createFakeRepository({ saveTaskProgress })
    const { result } = await renderLoadedHook(repository)

    act(() => {
      void result.current.toggleTask('w1-d1', true)
      void result.current.toggleTask('w1-d1', false)
    })

    expect(result.current.tasks[0]).toMatchObject({
      completed: false,
      completedAt: null,
    })

    await act(async () => {
      secondSave.resolve({
        taskId: 'w1-d1',
        completed: false,
        completedAt: null,
        updatedAt: '2026-07-15T10:00:00Z',
      })
      await secondSave.promise
    })

    await act(async () => {
      firstSave.resolve({
        taskId: 'w1-d1',
        completed: true,
        completedAt: '2026-07-15T09:00:00Z',
        updatedAt: '2026-07-15T09:00:00Z',
      })
      await firstSave.promise
    })

    expect(result.current.tasks[0]).toEqual({
      taskId: 'w1-d1',
      completed: false,
      completedAt: null,
      updatedAt: '2026-07-15T10:00:00Z',
    })
    expect(result.current.syncState).toBe('saved')
  })

  it('optimistically updates the learning start and applies the saved profile', async () => {
    const save = deferred<Profile>()
    const repository = createFakeRepository({
      updateLearningStart: vi.fn(() => save.promise),
    })
    const { result } = await renderLoadedHook(repository)
    let saveSucceeded: boolean | undefined

    act(() => {
      void result.current
        .updateLearningStart('2026-07-20')
        .then((succeeded) => {
          saveSucceeded = succeeded
        })
    })

    expect(result.current.profile).toEqual({
      displayName: '小林',
      learningStartedOn: '2026-07-20',
    })
    expect(result.current.syncState).toBe('saving')

    await act(async () => {
      save.resolve({
        displayName: '服务端名称',
        learningStartedOn: '2026-07-20',
      })
      await save.promise
    })

    expect(result.current.profile).toEqual({
      displayName: '服务端名称',
      learningStartedOn: '2026-07-20',
    })
    expect(result.current.syncState).toBe('saved')
    expect(saveSucceeded).toBe(true)
  })

  it('returns false when a learning start save is queued for retry', async () => {
    const repository = createFakeRepository({
      updateLearningStart: vi
        .fn()
        .mockRejectedValue(new Error('起始日保存失败')),
    })
    const { result } = await renderLoadedHook(repository)
    let saveSucceeded: boolean | undefined

    await act(async () => {
      saveSucceeded =
        await result.current.updateLearningStart('2026-07-20')
    })

    expect(saveSucceeded).toBe(false)
    expect(result.current.syncState).toBe('error')
    expect(result.current.error).toBe('起始日保存失败')
  })

  it('merges a late loaded profile into a failed optimistic learning start', async () => {
    const load = deferred<LearningData>()
    const save = deferred<Profile>()
    const loadedProfile: Profile = {
      displayName: '服务端名称',
      learningStartedOn: '2026-07-15',
    }
    const repository = createFakeRepository({
      loadLearningData: vi.fn(() => load.promise),
      updateLearningStart: vi.fn(() => save.promise),
    })
    const { result } = renderHook(() =>
      useLearningData({ userId: 'user-1', repository }),
    )

    await waitFor(() => {
      expect(repository.loadLearningData).toHaveBeenCalledWith('user-1')
    })

    act(() => {
      void result.current.updateLearningStart('2026-07-20')
    })

    expect(result.current.profile).toEqual({
      displayName: null,
      learningStartedOn: '2026-07-20',
    })

    await act(async () => {
      save.reject(new Error('保存结果丢失'))
      await expect(save.promise).rejects.toThrow('保存结果丢失')
    })

    await act(async () => {
      load.resolve({
        profile: loadedProfile,
        tasks: [],
        projects: [],
        notes: [],
      })
      await load.promise
    })

    expect(result.current.profile).toEqual({
      displayName: '服务端名称',
      learningStartedOn: '2026-07-20',
    })
    expect(result.current.syncState).toBe('error')
  })

  it('optimistically updates projects and notes before their saves finish', async () => {
    const projectSave = deferred<ProjectProgress>()
    const noteSave = deferred<WeeklyNote>()
    const repository = createFakeRepository({
      saveProjectProgress: vi.fn(() => projectSave.promise),
      saveWeeklyNote: vi.fn(() => noteSave.promise),
    })
    const { result } = await renderLoadedHook(repository)

    act(() => {
      void result.current.updateProject(
        'cli-calculator',
        'in_progress',
        '完成参数解析',
      )
      void result.current.updateNote(2, '循环还需要练习')
    })

    expect(result.current.projects[0]).toMatchObject({
      projectId: 'cli-calculator',
      status: 'in_progress',
      note: '完成参数解析',
    })
    expect(result.current.notes[0]).toMatchObject({
      weekNumber: 2,
      content: '循环还需要练习',
    })
    expect(result.current.syncState).toBe('saving')

    await act(async () => {
      projectSave.resolve({
        projectId: 'cli-calculator',
        status: 'in_progress',
        note: '完成参数解析',
        updatedAt: '2026-07-15T11:00:00Z',
      })
      noteSave.resolve({
        weekNumber: 2,
        content: '循环还需要练习',
        updatedAt: '2026-07-15T11:00:00Z',
      })
      await Promise.all([projectSave.promise, noteSave.promise])
    })

    expect(result.current.syncState).toBe('saved')
  })

  it('does not apply a save response from a previous user session', async () => {
    const save = deferred<TaskProgress>()
    const repository = createFakeRepository({
      loadLearningData: vi.fn((userId) =>
        Promise.resolve(userId === 'user-a' ? initialData : userBData),
      ),
      saveTaskProgress: vi.fn(() => save.promise),
    })
    const { result, rerender } = renderHook(
      ({ userId }: { userId: string | null }) =>
        useLearningData({ userId, repository }),
      {
        initialProps: { userId: 'user-a' },
      },
    )

    await waitFor(() => {
      expect(result.current.profile).toEqual(initialData.profile)
    })

    act(() => {
      void result.current.toggleTask('w1-d1', true)
    })

    rerender({ userId: 'user-b' })
    await waitFor(() => {
      expect(result.current.profile).toEqual(userBData.profile)
    })

    await act(async () => {
      save.resolve({
        taskId: 'w1-d1',
        completed: true,
        completedAt: '2026-07-15T09:00:00Z',
        updatedAt: '2026-07-15T09:00:01Z',
      })
      await save.promise
    })

    expect(repository.saveTaskProgress).toHaveBeenCalledWith(
      'user-a',
      'w1-d1',
      true,
      expect.any(String),
    )
    expect(result.current.profile).toEqual(userBData.profile)
    expect(result.current.tasks).toEqual(userBData.tasks)
    expect(result.current.error).toBeNull()
    expect(result.current.syncState).toBe('idle')
  })

  it('does not retry a pending operation after switching users', async () => {
    const saveTaskProgress = vi
      .fn()
      .mockRejectedValueOnce(new Error('用户 A 保存失败'))
      .mockResolvedValue(userBData.tasks[0])
    const repository = createFakeRepository({
      loadLearningData: vi.fn((userId) =>
        Promise.resolve(userId === 'user-a' ? initialData : userBData),
      ),
      saveTaskProgress,
    })
    const { result, rerender } = renderHook(
      ({ userId }: { userId: string | null }) =>
        useLearningData({ userId, repository }),
      {
        initialProps: { userId: 'user-a' },
      },
    )

    await waitFor(() => {
      expect(result.current.profile).toEqual(initialData.profile)
    })

    act(() => {
      void result.current.toggleTask('w1-d1', true)
    })
    await waitFor(() => {
      expect(result.current.syncState).toBe('error')
    })

    rerender({ userId: 'user-b' })
    await waitFor(() => {
      expect(result.current.profile).toEqual(userBData.profile)
    })

    await act(async () => {
      await result.current.retryPending()
    })

    expect(saveTaskProgress).toHaveBeenCalledTimes(1)
    expect(saveTaskProgress).toHaveBeenCalledWith(
      'user-a',
      'w1-d1',
      true,
      expect.any(String),
    )
    expect(result.current.tasks).toEqual(userBData.tasks)
    expect(result.current.error).toBeNull()
    expect(result.current.syncState).toBe('idle')
  })

  it('preserves an immediate task toggle while merging a late initial load', async () => {
    const load = deferred<LearningData>()
    const save = deferred<TaskProgress>()
    const loadedData: LearningData = {
      profile: initialData.profile,
      tasks: [
        initialData.tasks[0],
        {
          taskId: 'w1-d2',
          completed: true,
          completedAt: '2026-07-15T08:30:00Z',
          updatedAt: '2026-07-15T08:30:01Z',
        },
      ],
      projects: [
        {
          projectId: 'cli-calculator',
          status: 'in_progress',
          note: '完成参数解析',
          updatedAt: '2026-07-15T08:40:00Z',
        },
      ],
      notes: [
        {
          weekNumber: 1,
          content: '继续练习循环',
          updatedAt: '2026-07-15T08:50:00Z',
        },
      ],
    }
    const repository = createFakeRepository({
      loadLearningData: vi.fn(() => load.promise),
      saveTaskProgress: vi.fn(() => save.promise),
    })
    const { result } = renderHook(() =>
      useLearningData({ userId: 'user-1', repository }),
    )

    act(() => {
      void result.current.toggleTask('w1-d1', true)
    })

    await waitFor(() => {
      expect(repository.loadLearningData).toHaveBeenCalledWith('user-1')
    })

    await act(async () => {
      load.resolve(loadedData)
      await load.promise
    })

    expect(result.current.tasks).toEqual([
      expect.objectContaining({
        taskId: 'w1-d1',
        completed: true,
      }),
      loadedData.tasks[1],
    ])
    expect(result.current.profile).toEqual(loadedData.profile)
    expect(result.current.projects).toEqual(loadedData.projects)
    expect(result.current.notes).toEqual(loadedData.notes)
  })

  it('preserves an immediate project update while merging a new user late load', async () => {
    const load = deferred<LearningData>()
    const save = deferred<ProjectProgress>()
    const loadedData: LearningData = {
      profile: userBData.profile,
      tasks: [
        userBData.tasks[0],
        {
          taskId: 'w1-d2',
          completed: true,
          completedAt: '2026-08-01T08:30:00Z',
          updatedAt: '2026-08-01T08:30:01Z',
        },
      ],
      projects: [
        {
          projectId: 'cli-calculator',
          status: 'not_started',
          note: '',
          updatedAt: '2026-08-01T08:40:00Z',
        },
      ],
      notes: [
        {
          weekNumber: 1,
          content: '用户 B 的学习笔记',
          updatedAt: '2026-08-01T08:50:00Z',
        },
      ],
    }
    const repository = createFakeRepository({
      loadLearningData: vi.fn((loadedUserId) =>
        loadedUserId === 'user-a' ? Promise.resolve(initialData) : load.promise,
      ),
      saveProjectProgress: vi.fn(() => save.promise),
    })
    const { result, rerender } = renderHook(
      ({ userId }: { userId: string }) =>
        useLearningData({ userId, repository }),
      {
        initialProps: { userId: 'user-a' },
      },
    )

    await waitFor(() => {
      expect(result.current.profile).toEqual(initialData.profile)
    })

    rerender({ userId: 'user-b' })
    act(() => {
      void result.current.updateProject(
        'cli-calculator',
        'completed',
        '新用户立即完成',
      )
    })

    await waitFor(() => {
      expect(repository.loadLearningData).toHaveBeenCalledWith('user-b')
    })

    await act(async () => {
      load.resolve(loadedData)
      await load.promise
    })

    expect(result.current.projects).toEqual([
      expect.objectContaining({
        projectId: 'cli-calculator',
        status: 'completed',
        note: '新用户立即完成',
      }),
    ])
    expect(result.current.profile).toEqual(loadedData.profile)
    expect(result.current.tasks).toEqual(loadedData.tasks)
    expect(result.current.notes).toEqual(loadedData.notes)
  })

  it('merges unmodified resources from a late load by resource key', async () => {
    const load = deferred<LearningData>()
    const save = deferred<TaskProgress>()
    const loadedData: LearningData = {
      profile: initialData.profile,
      tasks: [
        initialData.tasks[0],
        {
          taskId: 'w1-d2',
          completed: true,
          completedAt: '2026-07-15T08:30:00Z',
          updatedAt: '2026-07-15T08:30:01Z',
        },
      ],
      projects: [
        {
          projectId: 'cli-calculator',
          status: 'in_progress',
          note: '完成参数解析',
          updatedAt: '2026-07-15T08:40:00Z',
        },
      ],
      notes: [
        {
          weekNumber: 1,
          content: '继续练习循环',
          updatedAt: '2026-07-15T08:50:00Z',
        },
      ],
    }
    const repository = createFakeRepository({
      loadLearningData: vi.fn(() => load.promise),
      saveTaskProgress: vi.fn(() => save.promise),
    })
    const { result } = renderHook(() =>
      useLearningData({ userId: 'user-1', repository }),
    )

    await waitFor(() => {
      expect(repository.loadLearningData).toHaveBeenCalledWith('user-1')
    })

    act(() => {
      void result.current.toggleTask('w1-d1', true)
    })

    await act(async () => {
      load.resolve(loadedData)
      await load.promise
    })

    expect(result.current.tasks).toEqual([
      expect.objectContaining({
        taskId: 'w1-d1',
        completed: true,
      }),
      loadedData.tasks[1],
    ])
    expect(result.current.profile).toEqual(loadedData.profile)
    expect(result.current.projects).toEqual(loadedData.projects)
    expect(result.current.notes).toEqual(loadedData.notes)
  })
})
