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
      await screen.findByRole('heading', { name: '学习总览' }),
    ).toBeInTheDocument()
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
      await screen.findByRole('heading', { name: '学习总览' }),
    ).toBeInTheDocument()
  })
})
