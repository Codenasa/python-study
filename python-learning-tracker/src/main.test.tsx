import { act, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  unsubscribe: vi.fn(),
}))

vi.mock('./lib/supabase', () => ({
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
    data: { session: null, user: null },
    error: null,
  })
  authMocks.signUp.mockResolvedValue({
    data: { session: null, user: null },
    error: null,
  })
  authMocks.signOut.mockResolvedValue({ error: null })
})

describe('main entry point', () => {
  it('mounts the app into the root element', async () => {
    const root = document.createElement('div')
    root.id = 'root'
    document.body.appendChild(root)

    try {
      vi.resetModules()

      await act(async () => {
        await import('./main')
      })

      expect(
        await screen.findByRole('heading', { name: '欢迎回来' }),
      ).toBeInTheDocument()
    } finally {
      root.remove()
    }
  })
})
