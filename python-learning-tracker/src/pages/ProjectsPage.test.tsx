import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectsPage } from './ProjectsPage'

const projectMocks = vi.hoisted(() => ({
  useLearningDataContext: vi.fn(),
  updateProject: vi.fn(),
}))

vi.mock('../app/LearningDataProvider', () => ({
  useLearningDataContext: projectMocks.useLearningDataContext,
}))

beforeEach(() => {
  vi.clearAllMocks()
  projectMocks.useLearningDataContext.mockReturnValue({
    loading: false,
    error: null,
    profile: {
      displayName: null,
      learningStartedOn: '2026-07-01',
    },
    tasks: [],
    projects: [],
    notes: [],
    syncState: 'idle',
    toggleTask: vi.fn(),
    updateProject: projectMocks.updateProject,
    updateNote: vi.fn(),
    updateLearningStart: vi.fn(),
    retryPending: vi.fn(),
  })
})

describe('ProjectsPage', () => {
  it('saves status immediately and note text only on blur', async () => {
    const user = userEvent.setup()
    render(<ProjectsPage />)

    await user.selectOptions(
      screen.getByLabelText('基础语法项目状态'),
      'in_progress',
    )

    expect(projectMocks.updateProject).toHaveBeenCalledWith(
      'syntax-basics',
      'in_progress',
      '',
    )

    projectMocks.updateProject.mockClear()
    const note = screen.getByLabelText('基础语法项目说明')
    await user.type(note, '我选择猜数字游戏')

    expect(projectMocks.updateProject).not.toHaveBeenCalled()

    await user.tab()

    expect(projectMocks.updateProject).toHaveBeenCalledWith(
      'syntax-basics',
      'in_progress',
      '我选择猜数字游戏',
    )
  })
})
