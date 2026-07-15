import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Session } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  unsubscribe: vi.fn(),
}))

const learningMocks = vi.hoisted(() => ({
  loadLearningData: vi.fn(),
  saveTaskProgress: vi.fn(),
  saveProjectProgress: vi.fn(),
  saveWeeklyNote: vi.fn(),
  updateLearningStart: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: authMocks.getSession,
      onAuthStateChange: authMocks.onAuthStateChange,
      signInWithPassword: authMocks.signInWithPassword,
      signUp: authMocks.signUp,
      signOut: authMocks.signOut,
    },
  },
}))

vi.mock('../lib/learningRepository', () => ({
  default: learningMocks,
  learningRepository: learningMocks,
}))

const session = {
  access_token: 'access-token',
  refresh_token: 'refresh-token',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: 'user-1',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-07-15T00:00:00.000Z',
  },
} as Session

beforeEach(() => {
  vi.clearAllMocks()
  window.history.replaceState({}, '', '/')
  authMocks.getSession.mockResolvedValue({
    data: { session: null },
    error: null,
  })
  authMocks.onAuthStateChange.mockReturnValue({
    data: {
      subscription: {
        unsubscribe: authMocks.unsubscribe,
      },
    },
  })
  authMocks.signInWithPassword.mockResolvedValue({
    data: { session, user: session.user },
    error: null,
  })
  authMocks.signUp.mockResolvedValue({
    data: { session, user: session.user },
    error: null,
  })
  authMocks.signOut.mockResolvedValue({ error: null })
  learningMocks.loadLearningData.mockResolvedValue({
    profile: {
      displayName: '小派',
      learningStartedOn: '2026-07-01',
    },
    tasks: [],
    projects: [],
    notes: [],
  })
  learningMocks.saveTaskProgress.mockResolvedValue({
    taskId: 'w1-d1',
    completed: true,
    completedAt: '2026-07-15T08:00:00.000Z',
    updatedAt: '2026-07-15T08:00:00.000Z',
  })
  learningMocks.saveProjectProgress.mockImplementation(
    async (_userId, value) => ({
      ...value,
      updatedAt: '2026-07-15T08:00:00.000Z',
    }),
  )
  learningMocks.saveWeeklyNote.mockImplementation(
    async (_userId, weekNumber, content) => ({
      weekNumber,
      content,
      updatedAt: '2026-07-15T08:00:00.000Z',
    }),
  )
  learningMocks.updateLearningStart.mockImplementation(
    async (_userId, learningStartedOn) => ({
      displayName: '小派',
      learningStartedOn,
    }),
  )
})

describe('App', () => {
  it('redirects a signed-out visitor from a protected route to auth', async () => {
    render(<App />)

    expect(
      await screen.findByRole('heading', { name: '欢迎回来' }),
    ).toBeInTheDocument()
  })

  it('renders the protected dashboard for an initialized session', async () => {
    authMocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })

    render(<App />)

    expect(
      await screen.findByRole('heading', {
        name: '72 项练习，逐页完成',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: '学习总览' }),
    ).toBeInTheDocument()
    expect(learningMocks.loadLearningData).toHaveBeenCalledOnce()
    expect(learningMocks.loadLearningData).toHaveBeenCalledWith('user-1')
  })

  it('navigates to the protected dashboard after successful login', async () => {
    const user = userEvent.setup()
    let authStateChange:
      | ((event: string, nextSession: Session | null) => void)
      | undefined

    window.history.replaceState({}, '', '/auth')
    authMocks.onAuthStateChange.mockImplementation((callback) => {
      authStateChange = callback
      return {
        data: {
          subscription: {
            unsubscribe: authMocks.unsubscribe,
          },
        },
      }
    })
    authMocks.signInWithPassword.mockImplementation(async () => {
      authStateChange?.('SIGNED_IN', session)
      return {
        data: { session, user: session.user },
        error: null,
      }
    })

    render(<App />)

    await user.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await user.type(screen.getByLabelText('密码'), 'python123')
    await user.click(screen.getByRole('button', { name: '登录账户' }))

    expect(
      await screen.findByRole('heading', {
        name: '72 项练习，逐页完成',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: '学习总览' }),
    ).toBeInTheDocument()
  })

  it('navigates across the protected learning pages', async () => {
    const user = userEvent.setup()
    authMocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })

    render(<App />)

    const desktopNavigation = await screen.findByRole('navigation', {
      name: '主导航',
    })
    await user.click(
      desktopNavigation.querySelector<HTMLAnchorElement>(
        'a[href="/roadmap"]',
      )!,
    )

    expect(
      await screen.findByRole('heading', { name: '12 周学习路线' }),
    ).toBeInTheDocument()
  })

  it('recalculates the current week as soon as the learning start changes', async () => {
    const user = userEvent.setup()
    const today = new Date()
    const initialStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 14,
    )
    const toDateInput = (date: Date) =>
      [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-')

    authMocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })
    learningMocks.loadLearningData.mockResolvedValue({
      profile: {
        displayName: '小派',
        learningStartedOn: toDateInput(initialStart),
      },
      tasks: [],
      projects: [],
      notes: [],
    })
    learningMocks.updateLearningStart.mockReturnValue(new Promise(() => {}))

    render(<App />)

    expect(await screen.findByText('第 3 周')).toBeInTheDocument()
    await user.click(
      screen.getByRole('button', { name: '设置学习起始日' }),
    )
    await user.clear(screen.getByLabelText('学习起始日'))
    await user.type(screen.getByLabelText('学习起始日'), toDateInput(today))
    await user.click(screen.getByRole('button', { name: '保存起始日' }))

    expect(await screen.findByText('第 1 周')).toBeInTheDocument()
  })

  it('shows a visible error when sign out fails', async () => {
    const user = userEvent.setup()
    authMocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })
    authMocks.signOut.mockResolvedValue({
      error: { message: 'network request failed' },
    })

    render(<App />)

    await user.click(await screen.findByRole('button', { name: '退出登录' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '网络连接失败，请检查网络后重试。',
    )
  })
})
