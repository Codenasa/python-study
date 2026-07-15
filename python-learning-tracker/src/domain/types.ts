export type CurriculumTask = {
  id: string
  title: string
  detail: string
  suggestedDay: 1 | 2 | 3 | 4 | 5 | 6
}

export type CurriculumWeek = {
  number: number
  phase: '基础语法' | '完整程序' | '方向实践'
  title: string
  goal: string
  outcome: string
  tasks: CurriculumTask[]
}

export type LearningProject = {
  id: string
  phase: string
  title: string
  options: string[]
  description: string
}

export type TaskProgress = {
  taskId: string
  completed: boolean
  completedAt: string | null
  updatedAt: string
}

export type ProjectStatus = 'not_started' | 'in_progress' | 'completed'

export type ProjectProgress = {
  projectId: string
  status: ProjectStatus
  note: string
  updatedAt: string
}

export type WeeklyNote = {
  weekNumber: number
  content: string
  updatedAt: string
}

export type Profile = {
  displayName: string | null
  learningStartedOn: string
}
