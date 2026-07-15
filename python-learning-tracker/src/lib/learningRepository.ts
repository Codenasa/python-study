import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  Profile,
  ProjectProgress,
  ProjectStatus,
  TaskProgress,
  WeeklyNote,
} from '../domain/types'
import { supabase } from './supabase'

export type ProfileRow = {
  display_name: string | null
  learning_started_on: string
}

export type ProfileUpdate = {
  learning_started_on: string
}

export type TaskProgressRow = {
  task_id: string
  completed: boolean
  completed_at: string | null
  updated_at: string
}

export type TaskProgressInsert = {
  user_id: string
  task_id: string
  completed: boolean
  completed_at: string | null
}

export type TaskProgressUpdate = Pick<
  TaskProgressInsert,
  'completed' | 'completed_at'
>

export type ProjectProgressRow = {
  project_id: string
  status: ProjectStatus
  note: string
  updated_at: string
}

export type ProjectProgressInsert = {
  user_id: string
  project_id: string
  status: ProjectStatus
  note: string
}

export type ProjectProgressUpdate = Pick<
  ProjectProgressInsert,
  'status' | 'note'
>

export type WeeklyNoteRow = {
  week_number: number
  content: string
  updated_at: string
}

export type WeeklyNoteInsert = {
  user_id: string
  week_number: number
  content: string
}

export type WeeklyNoteUpdate = Pick<WeeklyNoteInsert, 'content'>

export type LearningData = {
  profile: Profile
  tasks: TaskProgress[]
  projects: ProjectProgress[]
  notes: WeeklyNote[]
}

export interface LearningRepository {
  loadLearningData: (userId: string) => Promise<LearningData>
  saveTaskProgress: (
    userId: string,
    taskId: string,
    completed: boolean,
    completedAt?: string,
  ) => Promise<TaskProgress>
  saveProjectProgress: (
    userId: string,
    value: Omit<ProjectProgress, 'updatedAt'>,
  ) => Promise<ProjectProgress>
  saveWeeklyNote: (
    userId: string,
    weekNumber: number,
    content: string,
  ) => Promise<WeeklyNote>
  updateLearningStart: (
    userId: string,
    learningStartedOn: string,
  ) => Promise<Profile>
}

export function mapProfileRow(row: ProfileRow): Profile {
  return {
    displayName: row.display_name,
    learningStartedOn: row.learning_started_on,
  }
}

export function mapTaskRow(row: TaskProgressRow): TaskProgress {
  return {
    taskId: row.task_id,
    completed: row.completed,
    completedAt: row.completed_at,
    updatedAt: row.updated_at,
  }
}

export function mapProjectRow(row: ProjectProgressRow): ProjectProgress {
  return {
    projectId: row.project_id,
    status: row.status,
    note: row.note,
    updatedAt: row.updated_at,
  }
}

export function mapWeeklyNoteRow(row: WeeklyNoteRow): WeeklyNote {
  return {
    weekNumber: row.week_number,
    content: row.content,
    updatedAt: row.updated_at,
  }
}

export function buildLearningStartUpdate(
  learningStartedOn: string,
): ProfileUpdate {
  return {
    learning_started_on: learningStartedOn,
  }
}

export function buildTaskUpsert(
  userId: string,
  taskId: string,
  completed: boolean,
  completedAt: string | null,
): TaskProgressInsert {
  return {
    user_id: userId,
    task_id: taskId,
    completed,
    completed_at: completed ? completedAt : null,
  }
}

export function buildProjectUpsert(
  userId: string,
  value: Omit<ProjectProgress, 'updatedAt'>,
): ProjectProgressInsert {
  return {
    user_id: userId,
    project_id: value.projectId,
    status: value.status,
    note: value.note,
  }
}

export function buildWeeklyNoteUpsert(
  userId: string,
  weekNumber: number,
  content: string,
): WeeklyNoteInsert {
  return {
    user_id: userId,
    week_number: weekNumber,
    content,
  }
}

function errorMessage(error: unknown) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message
  }

  return '未知错误'
}

function repositoryError(action: string, error: unknown) {
  return new Error(`${action}：${errorMessage(error)}`)
}

export function createLearningRepository(
  client: SupabaseClient = supabase,
  now: () => string = () => new Date().toISOString(),
): LearningRepository {
  return {
    async loadLearningData(userId) {
      const [profileResult, taskResult, projectResult, noteResult] =
        await Promise.all([
          client
            .from('profiles')
            .select('display_name,learning_started_on')
            .eq('id', userId)
            .single(),
          client
            .from('task_progress')
            .select('task_id,completed,completed_at,updated_at')
            .eq('user_id', userId),
          client
            .from('project_progress')
            .select('project_id,status,note,updated_at')
            .eq('user_id', userId),
          client
            .from('weekly_notes')
            .select('week_number,content,updated_at')
            .eq('user_id', userId),
        ])

      const failedResult = [
        profileResult,
        taskResult,
        projectResult,
        noteResult,
      ].find((result) => result.error)

      if (failedResult?.error) {
        throw repositoryError('加载学习数据失败', failedResult.error)
      }

      if (!profileResult.data) {
        throw repositoryError('加载学习数据失败', {
          message: '未找到学习档案',
        })
      }

      return {
        profile: mapProfileRow(profileResult.data as ProfileRow),
        tasks: (taskResult.data ?? []).map((row) =>
          mapTaskRow(row as TaskProgressRow),
        ),
        projects: (projectResult.data ?? []).map((row) =>
          mapProjectRow(row as ProjectProgressRow),
        ),
        notes: (noteResult.data ?? []).map((row) =>
          mapWeeklyNoteRow(row as WeeklyNoteRow),
        ),
      }
    },

    async saveTaskProgress(userId, taskId, completed, completedAt) {
      const payload = buildTaskUpsert(
        userId,
        taskId,
        completed,
        completed ? (completedAt ?? now()) : null,
      )
      const { data, error } = await client
        .from('task_progress')
        .upsert(payload, { onConflict: 'user_id,task_id' })
        .select('task_id,completed,completed_at,updated_at')
        .single()

      if (error || !data) {
        throw repositoryError('保存任务进度失败', error)
      }

      return mapTaskRow(data as TaskProgressRow)
    },

    async saveProjectProgress(userId, value) {
      const payload = buildProjectUpsert(userId, value)
      const { data, error } = await client
        .from('project_progress')
        .upsert(payload, { onConflict: 'user_id,project_id' })
        .select('project_id,status,note,updated_at')
        .single()

      if (error || !data) {
        throw repositoryError('保存项目进度失败', error)
      }

      return mapProjectRow(data as ProjectProgressRow)
    },

    async saveWeeklyNote(userId, weekNumber, content) {
      const payload = buildWeeklyNoteUpsert(userId, weekNumber, content)
      const { data, error } = await client
        .from('weekly_notes')
        .upsert(payload, { onConflict: 'user_id,week_number' })
        .select('week_number,content,updated_at')
        .single()

      if (error || !data) {
        throw repositoryError('保存每周笔记失败', error)
      }

      return mapWeeklyNoteRow(data as WeeklyNoteRow)
    },

    async updateLearningStart(userId, learningStartedOn) {
      const { data, error } = await client
        .from('profiles')
        .update(buildLearningStartUpdate(learningStartedOn))
        .eq('id', userId)
        .select('display_name,learning_started_on')
        .single()

      if (error || !data) {
        throw repositoryError('更新学习开始日期失败', error)
      }

      return mapProfileRow(data as ProfileRow)
    },
  }
}

export const learningRepository = createLearningRepository()

export default learningRepository
