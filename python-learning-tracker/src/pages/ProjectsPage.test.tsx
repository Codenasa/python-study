import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { ProjectsPage } from './ProjectsPage'

const projectMocks = vi.hoisted(() => ({
  useLearningDataContext: vi.fn(),
  updateProject: vi.fn(),
}))

vi.mock('../app/LearningDataProvider', () => ({
  useLearningDataContext: projectMocks.useLearningDataContext,
}))

function setupTimedUser() {
  vi.useFakeTimers()
  vi.stubGlobal('jest', {
    advanceTimersByTime: vi.advanceTimersByTime,
  })
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
}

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

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('ProjectsPage', () => {
  it('saves status immediately and debounces note text for 500ms', async () => {
    const user = setupTimedUser()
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
    await vi.advanceTimersByTimeAsync(499)
    expect(projectMocks.updateProject).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)

    expect(projectMocks.updateProject).toHaveBeenCalledWith(
      'syntax-basics',
      'in_progress',
      '我选择猜数字游戏',
    )
  })

  it('flushes a changed project note on unmount', async () => {
    const user = setupTimedUser()
    const view = render(<ProjectsPage />)

    await user.type(
      screen.getByLabelText('基础语法项目说明'),
      '离开组件前保存',
    )
    view.unmount()

    expect(projectMocks.updateProject).toHaveBeenCalledWith(
      'syntax-basics',
      'not_started',
      '离开组件前保存',
    )
  })

  it('flushes a changed project note on pagehide', async () => {
    const user = setupTimedUser()
    render(<ProjectsPage />)

    await user.type(
      screen.getByLabelText('基础语法项目说明'),
      '页面离开前保存',
    )
    window.dispatchEvent(new PageTransitionEvent('pagehide'))

    expect(projectMocks.updateProject).toHaveBeenCalledWith(
      'syntax-basics',
      'not_started',
      '页面离开前保存',
    )
  })
})
