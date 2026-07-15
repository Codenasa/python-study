import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Session } from '@supabase/supabase-js'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AuthProvider,
  type AuthResult,
  useAuth,
} from '../app/AuthProvider'
import { ProtectedRoute } from '../app/ProtectedRoute'
import { AuthForm } from './AuthPage'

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
    data: { session: null, user: null },
    error: null,
  })
  authMocks.signUp.mockResolvedValue({
    data: { session, user: session.user },
    error: null,
  })
  authMocks.signOut.mockResolvedValue({ error: null })
})

describe('AuthForm', () => {
  it('submits login credentials to signIn', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockResolvedValue({ error: null })

    render(
      <AuthForm
        signIn={signIn}
        signUp={vi.fn().mockResolvedValue({ error: null })}
      />,
    )

    await user.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await user.type(screen.getByLabelText('密码'), 'python123')
    await user.click(screen.getByRole('button', { name: '登录账户' }))

    await waitFor(() => {
      expect(signIn).toHaveBeenCalledWith(
        'learner@example.com',
        'python123',
      )
    })
  })

  it('shows the Chinese error returned by signIn', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockResolvedValue({
      error: '邮箱或密码错误，请检查后重试。',
    })

    render(
      <AuthForm
        signIn={signIn}
        signUp={vi.fn().mockResolvedValue({ error: null })}
      />,
    )

    await user.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await user.type(screen.getByLabelText('密码'), 'wrongpass')
    await user.click(screen.getByRole('button', { name: '登录账户' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '邮箱或密码错误，请检查后重试。',
    )
  })

  it('validates the minimum password length before registration', async () => {
    const user = userEvent.setup()
    const signUp = vi.fn().mockResolvedValue({ error: null })

    render(
      <AuthForm
        signIn={vi.fn().mockResolvedValue({ error: null })}
        signUp={signUp}
      />,
    )

    await user.click(screen.getByRole('tab', { name: '注册' }))
    await user.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await user.type(screen.getByLabelText('密码'), 'short')
    await user.click(screen.getByRole('button', { name: '创建账户' }))

    expect(signUp).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      '密码至少需要 8 个字符。',
    )
  })

  it('shows an email confirmation message after registration', async () => {
    const user = userEvent.setup()
    const signUp = vi.fn().mockResolvedValue({
      error: null,
      needsEmailConfirmation: true,
    })

    render(
      <AuthForm
        signIn={vi.fn().mockResolvedValue({ error: null })}
        signUp={signUp}
      />,
    )

    await user.click(screen.getByRole('tab', { name: '注册' }))
    await user.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await user.type(screen.getByLabelText('密码'), 'python123')
    await user.click(screen.getByRole('button', { name: '创建账户' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      '确认邮件已发送，请前往邮箱完成验证。',
    )
  })
})

function AuthStateProbe() {
  const { loading, session: currentSession } = useAuth()

  if (loading) {
    return <span>loading</span>
  }

  return <span>{currentSession ? 'signed-in' : 'signed-out'}</span>
}

function AuthActionProbe() {
  const { signIn, signOut, signUp } = useAuth()
  const [result, setResult] = useState<AuthResult>({ error: null })

  return (
    <>
      <button
        type="button"
        onClick={() => void signIn('learner@example.com', 'python123').then(setResult)}
      >
        provider-sign-in
      </button>
      <button
        type="button"
        onClick={() => void signUp('learner@example.com', 'python123').then(setResult)}
      >
        provider-sign-up
      </button>
      <button type="button" onClick={() => void signOut().then(setResult)}>
        provider-sign-out
      </button>
      <output>{result.error ?? String(result.needsEmailConfirmation ?? '')}</output>
    </>
  )
}

describe('AuthProvider', () => {
  it('loads the session, follows auth changes, and unsubscribes on unmount', async () => {
    let authStateChange:
      | ((event: string, nextSession: Session | null) => void)
      | undefined

    authMocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })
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

    const { unmount } = render(
      <AuthProvider>
        <AuthStateProbe />
      </AuthProvider>,
    )

    expect(screen.getByText('loading')).toBeInTheDocument()
    expect(await screen.findByText('signed-in')).toBeInTheDocument()
    expect(authMocks.getSession).toHaveBeenCalledOnce()
    expect(authMocks.onAuthStateChange).toHaveBeenCalledOnce()

    act(() => {
      authStateChange?.('SIGNED_OUT', null)
    })
    expect(screen.getByText('signed-out')).toBeInTheDocument()

    unmount()
    expect(authMocks.unsubscribe).toHaveBeenCalledOnce()
  })

  it.each([
    {
      button: 'provider-sign-in',
      method: authMocks.signInWithPassword,
      message: 'Invalid login credentials',
      expected: '邮箱或密码错误，请检查后重试。',
    },
    {
      button: 'provider-sign-up',
      method: authMocks.signUp,
      message: 'User already registered',
      expected: '该邮箱已注册，请直接登录。',
    },
    {
      button: 'provider-sign-up',
      method: authMocks.signUp,
      message: 'Password should be at least 8 characters',
      expected: '密码至少需要 8 个字符。',
    },
    {
      button: 'provider-sign-in',
      method: authMocks.signInWithPassword,
      message: 'Failed to fetch',
      expected: '网络连接失败，请检查网络后重试。',
    },
    {
      button: 'provider-sign-in',
      method: authMocks.signInWithPassword,
      message: 'Unexpected auth service response',
      expected: '认证操作失败，请稍后重试。',
    },
  ])('translates $message into a safe Chinese error', async ({
    button,
    method,
    message,
    expected,
  }) => {
    const user = userEvent.setup()
    method.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message },
    })

    render(
      <AuthProvider>
        <AuthActionProbe />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: button }))

    expect(await screen.findByText(expected)).toBeInTheDocument()
    expect(method).toHaveBeenCalledWith({
      email: 'learner@example.com',
      password: 'python123',
    })
  })

  it('marks registration without a session as needing email confirmation', async () => {
    const user = userEvent.setup()
    authMocks.signUp.mockResolvedValueOnce({
      data: { session: null, user: session.user },
      error: null,
    })

    render(
      <AuthProvider>
        <AuthActionProbe />
      </AuthProvider>,
    )

    await user.click(
      screen.getByRole('button', { name: 'provider-sign-up' }),
    )

    expect(await screen.findByText('true')).toBeInTheDocument()
  })

  it('signs out through Supabase', async () => {
    const user = userEvent.setup()

    render(
      <AuthProvider>
        <AuthActionProbe />
      </AuthProvider>,
    )

    await user.click(
      screen.getByRole('button', { name: 'provider-sign-out' }),
    )

    await waitFor(() => {
      expect(authMocks.signOut).toHaveBeenCalledOnce()
    })
  })
})

describe('ProtectedRoute', () => {
  it('shows a branded loading state while authentication is loading', () => {
    authMocks.getSession.mockReturnValue(new Promise(() => undefined))

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/private']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<p>private content</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(screen.getByText('PyPath')).toBeInTheDocument()
  })

  it('redirects signed-out visitors to the auth page', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/private']}>
          <Routes>
            <Route path="/auth" element={<p>auth page</p>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<p>private content</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(await screen.findByText('auth page')).toBeInTheDocument()
  })

  it('renders protected content for an authenticated user', async () => {
    authMocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/private']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<p>private content</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(await screen.findByText('private content')).toBeInTheDocument()
  })
})
