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

type FakeAuthOverrides = Partial<
  Pick<
    typeof authMocks,
    | 'getSession'
    | 'onAuthStateChange'
    | 'signInWithPassword'
    | 'signUp'
    | 'signOut'
  >
>

function createFakeClient(overrides: FakeAuthOverrides = {}) {
  return {
    auth: {
      getSession: authMocks.getSession,
      onAuthStateChange: authMocks.onAuthStateChange,
      signInWithPassword: authMocks.signInWithPassword,
      signUp: authMocks.signUp,
      signOut: authMocks.signOut,
      ...overrides,
    },
  }
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, reject, resolve }
}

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
  it('calls onAuthenticated after a successful login', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockResolvedValue({ error: null })
    const onAuthenticated = vi.fn()

    render(
      <AuthForm
        onAuthenticated={onAuthenticated}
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
    expect(onAuthenticated).toHaveBeenCalledOnce()
  })

  it('does not call onAuthenticated when login fails', async () => {
    const user = userEvent.setup()
    const signIn = vi.fn().mockResolvedValue({
      error: '邮箱或密码错误，请检查后重试。',
    })
    const onAuthenticated = vi.fn()

    render(
      <AuthForm
        onAuthenticated={onAuthenticated}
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
    expect(onAuthenticated).not.toHaveBeenCalled()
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

  it('calls onAuthenticated after direct registration', async () => {
    const user = userEvent.setup()
    const signUp = vi.fn().mockResolvedValue({
      error: null,
    })
    const onAuthenticated = vi.fn()

    render(
      <AuthForm
        onAuthenticated={onAuthenticated}
        signIn={vi.fn().mockResolvedValue({ error: null })}
        signUp={signUp}
      />,
    )

    await user.click(screen.getByRole('tab', { name: '注册' }))
    await user.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await user.type(screen.getByLabelText('密码'), 'python123')
    await user.click(screen.getByRole('button', { name: '创建账户' }))

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledOnce()
    })
  })

  it('explains that registration signs the learner in immediately', async () => {
    const user = userEvent.setup()

    render(
      <AuthForm
        signIn={vi.fn().mockResolvedValue({ error: null })}
        signUp={vi.fn().mockResolvedValue({ error: null })}
      />,
    )

    await user.click(screen.getByRole('tab', { name: '注册' }))

    expect(
      screen.getByText('注册后将直接登录并开始学习。'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/邮箱验证/)).not.toBeInTheDocument()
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
      <output data-testid="auth-result">{JSON.stringify(result)}</output>
      <output>{result.error ?? ''}</output>
    </>
  )
}

describe('AuthProvider', () => {
  it('uses an injected Supabase client instead of the production singleton', async () => {
    const injectedGetSession = vi.fn().mockResolvedValue({
      data: { session },
      error: null,
    })

    render(
      <AuthProvider
        client={createFakeClient({ getSession: injectedGetSession })}
      >
        <AuthStateProbe />
      </AuthProvider>,
    )

    expect(await screen.findByText('signed-in')).toBeInTheDocument()
    expect(injectedGetSession).toHaveBeenCalledOnce()
    expect(authMocks.getSession).not.toHaveBeenCalled()
  })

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
      <AuthProvider client={createFakeClient()}>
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

  it('does not let a stale getSession result overwrite a newer auth event', async () => {
    const deferredSession = createDeferred<{
      data: { session: Session | null }
      error: null
    }>()
    let authStateChange:
      | ((event: string, nextSession: Session | null) => void)
      | undefined

    authMocks.getSession.mockReturnValue(deferredSession.promise)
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

    render(
      <AuthProvider client={createFakeClient()}>
        <AuthStateProbe />
      </AuthProvider>,
    )

    act(() => {
      authStateChange?.('SIGNED_IN', session)
    })
    expect(screen.getByText('signed-in')).toBeInTheDocument()

    await act(async () => {
      deferredSession.resolve({ data: { session: null }, error: null })
      await deferredSession.promise
    })

    expect(screen.getByText('signed-in')).toBeInTheDocument()
  })

  it('keeps the authenticated session after sign-up emits before signUp resolves', async () => {
    let authStateChange:
      | ((event: string, nextSession: Session | null) => void)
      | undefined
    const deferredSignUp = createDeferred<{
      data: { session: Session | null; user: Session['user'] | null }
      error: null
    }>()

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
    authMocks.signUp.mockReturnValue(deferredSignUp.promise)

    render(
      <AuthProvider client={createFakeClient()}>
        <AuthActionProbe />
        <AuthStateProbe />
      </AuthProvider>,
    )

    await screen.findByText('signed-out')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'provider-sign-up' }))

    act(() => {
      authStateChange?.('SIGNED_IN', session)
    })
    expect(screen.getByText('signed-in')).toBeInTheDocument()

    await act(async () => {
      deferredSignUp.resolve({
        data: { session, user: session.user },
        error: null,
      })
      await deferredSignUp.promise
    })

    expect(screen.getByText('signed-in')).toBeInTheDocument()
  })

  it('ignores getSession resolution after unmount', async () => {
    const deferredSession = createDeferred<{
      data: { session: Session | null }
      error: null
    }>()
    authMocks.getSession.mockReturnValue(deferredSession.promise)

    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)

    const { unmount } = render(
      <AuthProvider client={createFakeClient()}>
        <AuthStateProbe />
      </AuthProvider>,
    )

    unmount()

    await act(async () => {
      deferredSession.resolve({ data: { session }, error: null })
      await deferredSession.promise
    })

    expect(authMocks.unsubscribe).toHaveBeenCalledOnce()
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it('shows signed-out when session loading fails', async () => {
    authMocks.getSession.mockRejectedValue(new Error('session unavailable'))

    render(
      <AuthProvider client={createFakeClient()}>
        <AuthStateProbe />
      </AuthProvider>,
    )

    expect(await screen.findByText('signed-out')).toBeInTheDocument()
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
      button: 'provider-sign-out',
      method: authMocks.signOut,
      message: 'Unexpected provider error',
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
      <AuthProvider client={createFakeClient()}>
        <AuthActionProbe />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: button }))

    expect(await screen.findByText(expected)).toBeInTheDocument()
  })

  it.each([
    ['provider-sign-in', authMocks.signInWithPassword],
    ['provider-sign-up', authMocks.signUp],
    ['provider-sign-out', authMocks.signOut],
  ])('normalizes rejected %s requests', async (button, method) => {
    const user = userEvent.setup()
    method.mockRejectedValueOnce(new Error('Failed to fetch'))

    render(
      <AuthProvider client={createFakeClient()}>
        <AuthActionProbe />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: button }))

    expect(
      await screen.findByText('网络连接失败，请检查网络后重试。'),
    ).toBeInTheDocument()
  })
})

describe('ProtectedRoute', () => {
  it('redirects anonymous users to the auth page', async () => {
    render(
      <MemoryRouter initialEntries={['/private']}>
        <AuthProvider client={createFakeClient()}>
          <Routes>
            <Route path="/auth" element={<span>auth-page</span>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<span>private-page</span>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByText('auth-page')).toBeInTheDocument()
  })

  it('renders protected content for authenticated users', async () => {
    authMocks.getSession.mockResolvedValue({
      data: { session },
      error: null,
    })

    render(
      <MemoryRouter initialEntries={['/private']}>
        <AuthProvider client={createFakeClient()}>
          <Routes>
            <Route path="/auth" element={<span>auth-page</span>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<span>private-page</span>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByText('private-page')).toBeInTheDocument()
  })
})
