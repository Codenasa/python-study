import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import {
  buildProjectUpsert,
  buildTaskUpsert,
  buildWeeklyNoteUpsert,
  createLearningRepository,
  mapProfileRow,
  mapProjectRow,
  mapTaskRow,
  mapWeeklyNoteRow,
} from './learningRepository'

type QueryResult = {
  data: unknown
  error: { message: string } | null
}

function createQuery(result: QueryResult) {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    single: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    then: (
      resolve: (value: QueryResult) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise.resolve(result).then(resolve, reject),
  }

  query.select.mockReturnValue(query)
  query.eq.mockReturnValue(query)
  query.upsert.mockReturnValue(query)
  query.update.mockReturnValue(query)
  query.single.mockResolvedValue(result)

  return query
}

function asClient(from: ReturnType<typeof vi.fn>) {
  return { from } as unknown as SupabaseClient
}

describe('learning repository mapping', () => {
  it('maps a database task row to the domain model', () => {
    expect(
      mapTaskRow({
        task_id: 'w1-d1',
        completed: true,
        completed_at: '2026-07-15T08:00:00Z',
        updated_at: '2026-07-15T08:00:00Z',
      }),
    ).toEqual({
      taskId: 'w1-d1',
      completed: true,
      completedAt: '2026-07-15T08:00:00Z',
      updatedAt: '2026-07-15T08:00:00Z',
    })
  })

  it('maps profile, project, and note snake_case rows', () => {
    expect(
      mapProfileRow({
        display_name: '小林',
        learning_started_on: '2026-07-15',
      }),
    ).toEqual({
      displayName: '小林',
      learningStartedOn: '2026-07-15',
    })
    expect(
      mapProjectRow({
        project_id: 'cli-calculator',
        status: 'in_progress',
        note: '完成参数解析',
        updated_at: '2026-07-15T08:00:00Z',
      }),
    ).toEqual({
      projectId: 'cli-calculator',
      status: 'in_progress',
      note: '完成参数解析',
      updatedAt: '2026-07-15T08:00:00Z',
    })
    expect(
      mapWeeklyNoteRow({
        week_number: 2,
        content: '循环还需要练习',
        updated_at: '2026-07-15T08:00:00Z',
      }),
    ).toEqual({
      weekNumber: 2,
      content: '循环还需要练习',
      updatedAt: '2026-07-15T08:00:00Z',
    })
  })

  it('builds exact upsert payloads for each progress resource', () => {
    expect(
      buildTaskUpsert(
        'user-1',
        'w1-d1',
        true,
        '2026-07-15T08:00:00Z',
      ),
    ).toEqual({
      user_id: 'user-1',
      task_id: 'w1-d1',
      completed: true,
      completed_at: '2026-07-15T08:00:00Z',
    })
    expect(
      buildProjectUpsert('user-1', {
        projectId: 'cli-calculator',
        status: 'in_progress',
        note: '完成参数解析',
      }),
    ).toEqual({
      user_id: 'user-1',
      project_id: 'cli-calculator',
      status: 'in_progress',
      note: '完成参数解析',
    })
    expect(buildWeeklyNoteUpsert('user-1', 2, '循环还需要练习')).toEqual({
      user_id: 'user-1',
      week_number: 2,
      content: '循环还需要练习',
    })
  })

  it('sets completed_at to null when a task is marked incomplete', () => {
    expect(
      buildTaskUpsert(
        'user-1',
        'w1-d1',
        false,
        '2026-07-15T08:00:00Z',
      ),
    ).toEqual({
      user_id: 'user-1',
      task_id: 'w1-d1',
      completed: false,
      completed_at: null,
    })
  })
})

describe('learning repository queries', () => {
  it('loads profile, tasks, projects, and notes scoped to the current user', async () => {
    const profileQuery = createQuery({
      data: {
        display_name: '小林',
        learning_started_on: '2026-07-15',
      },
      error: null,
    })
    const taskQuery = createQuery({
      data: [
        {
          task_id: 'w1-d1',
          completed: true,
          completed_at: '2026-07-15T08:00:00Z',
          updated_at: '2026-07-15T08:00:00Z',
        },
      ],
      error: null,
    })
    const projectQuery = createQuery({
      data: [
        {
          project_id: 'cli-calculator',
          status: 'in_progress',
          note: '',
          updated_at: '2026-07-15T08:00:00Z',
        },
      ],
      error: null,
    })
    const noteQuery = createQuery({
      data: [
        {
          week_number: 1,
          content: '完成第一周',
          updated_at: '2026-07-15T08:00:00Z',
        },
      ],
      error: null,
    })
    const from = vi.fn((table: string) => {
      if (table === 'profiles') return profileQuery
      if (table === 'task_progress') return taskQuery
      if (table === 'project_progress') return projectQuery
      return noteQuery
    })
    const repository = createLearningRepository(asClient(from))

    await expect(repository.loadLearningData('user-1')).resolves.toEqual({
      profile: {
        displayName: '小林',
        learningStartedOn: '2026-07-15',
      },
      tasks: [
        {
          taskId: 'w1-d1',
          completed: true,
          completedAt: '2026-07-15T08:00:00Z',
          updatedAt: '2026-07-15T08:00:00Z',
        },
      ],
      projects: [
        {
          projectId: 'cli-calculator',
          status: 'in_progress',
          note: '',
          updatedAt: '2026-07-15T08:00:00Z',
        },
      ],
      notes: [
        {
          weekNumber: 1,
          content: '完成第一周',
          updatedAt: '2026-07-15T08:00:00Z',
        },
      ],
    })

    expect(profileQuery.eq).toHaveBeenCalledWith('id', 'user-1')
    expect(taskQuery.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(projectQuery.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(noteQuery.eq).toHaveBeenCalledWith('user_id', 'user-1')
  })

  it('throws an identifiable Chinese error when loading fails', async () => {
    const failedQuery = createQuery({
      data: null,
      error: { message: 'network unavailable' },
    })
    const from = vi.fn(() => failedQuery)
    const repository = createLearningRepository(asClient(from))

    await expect(repository.loadLearningData('user-1')).rejects.toThrow(
      '加载学习数据失败',
    )
  })

  it('upserts task progress with the required conflict key and maps the row', async () => {
    const query = createQuery({
      data: {
        task_id: 'w1-d1',
        completed: false,
        completed_at: null,
        updated_at: '2026-07-15T09:00:00Z',
      },
      error: null,
    })
    const repository = createLearningRepository(
      asClient(vi.fn(() => query)),
      () => '2026-07-15T08:00:00Z',
    )

    await expect(
      repository.saveTaskProgress('user-1', 'w1-d1', false),
    ).resolves.toEqual({
      taskId: 'w1-d1',
      completed: false,
      completedAt: null,
      updatedAt: '2026-07-15T09:00:00Z',
    })
    expect(query.upsert).toHaveBeenCalledWith(
      {
        user_id: 'user-1',
        task_id: 'w1-d1',
        completed: false,
        completed_at: null,
      },
      { onConflict: 'user_id,task_id' },
    )
    expect(query.single).toHaveBeenCalledOnce()
  })

  it('uses an explicit completedAt when saving a completed task', async () => {
    const query = createQuery({
      data: {
        task_id: 'w1-d1',
        completed: true,
        completed_at: '2026-07-15T09:00:00Z',
        updated_at: '2026-07-15T09:00:01Z',
      },
      error: null,
    })
    const repository = createLearningRepository(
      asClient(vi.fn(() => query)),
      () => '2026-07-15T10:00:00Z',
    )

    await repository.saveTaskProgress(
      'user-1',
      'w1-d1',
      true,
      '2026-07-15T09:00:00Z',
    )

    expect(query.upsert).toHaveBeenCalledWith(
      {
        user_id: 'user-1',
        task_id: 'w1-d1',
        completed: true,
        completed_at: '2026-07-15T09:00:00Z',
      },
      { onConflict: 'user_id,task_id' },
    )
  })

  it('uses the resource conflict keys for projects and weekly notes', async () => {
    const projectQuery = createQuery({
      data: {
        project_id: 'cli-calculator',
        status: 'completed',
        note: '完成',
        updated_at: '2026-07-15T09:00:00Z',
      },
      error: null,
    })
    const noteQuery = createQuery({
      data: {
        week_number: 1,
        content: '本周完成',
        updated_at: '2026-07-15T09:00:00Z',
      },
      error: null,
    })
    const from = vi.fn((table: string) =>
      table === 'project_progress' ? projectQuery : noteQuery,
    )
    const repository = createLearningRepository(asClient(from))

    await repository.saveProjectProgress('user-1', {
      projectId: 'cli-calculator',
      status: 'completed',
      note: '完成',
    })
    await repository.saveWeeklyNote('user-1', 1, '本周完成')

    expect(projectQuery.upsert).toHaveBeenCalledWith(
      {
        user_id: 'user-1',
        project_id: 'cli-calculator',
        status: 'completed',
        note: '完成',
      },
      { onConflict: 'user_id,project_id' },
    )
    expect(noteQuery.upsert).toHaveBeenCalledWith(
      {
        user_id: 'user-1',
        week_number: 1,
        content: '本周完成',
      },
      { onConflict: 'user_id,week_number' },
    )
  })

  it('updates only the current user profile learning start date', async () => {
    const query = createQuery({
      data: {
        display_name: '小林',
        learning_started_on: '2026-07-20',
      },
      error: null,
    })
    const repository = createLearningRepository(
      asClient(vi.fn(() => query)),
    )

    await expect(
      repository.updateLearningStart('user-1', '2026-07-20'),
    ).resolves.toEqual({
      displayName: '小林',
      learningStartedOn: '2026-07-20',
    })
    expect(query.update).toHaveBeenCalledWith({
      learning_started_on: '2026-07-20',
    })
    expect(query.eq).toHaveBeenCalledWith('id', 'user-1')
    expect(query.single).toHaveBeenCalledOnce()
  })
})
