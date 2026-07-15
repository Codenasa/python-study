import type { Session, SupabaseClient } from '@supabase/supabase-js'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '../lib/supabase'

export interface AuthResult {
  error: string | null
  needsEmailConfirmation?: boolean
}

interface AuthContextValue {
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<AuthResult>
  signOut: () => Promise<AuthResult>
}

export interface AuthClient {
  auth: Pick<
    SupabaseClient['auth'],
    | 'getSession'
    | 'onAuthStateChange'
    | 'signInWithPassword'
    | 'signUp'
    | 'signOut'
  >
}

interface AuthProviderProps {
  children: ReactNode
  client?: AuthClient
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message
  }

  return ''
}

function translateAuthError(error: unknown) {
  const message = getErrorMessage(error).toLowerCase()

  if (
    message.includes('invalid login credentials') ||
    message.includes('invalid credentials')
  ) {
    return '邮箱或密码错误，请检查后重试。'
  }

  if (
    message.includes('password should be at least') ||
    message.includes('password too short') ||
    message.includes('weak password')
  ) {
    return '密码至少需要 8 个字符。'
  }

  if (
    message.includes('failed to fetch') ||
    message.includes('fetch failed') ||
    message.includes('network')
  ) {
    return '网络连接失败，请检查网络后重试。'
  }

  return '认证操作失败，请稍后重试。'
}

function isDuplicateRegistrationError(error: unknown) {
  const message = getErrorMessage(error).toLowerCase()

  return (
    message.includes('duplicate') ||
    message.includes('already registered') ||
    message.includes('already been registered')
  )
}

export function AuthProvider({
  children,
  client = supabase,
}: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    let receivedAuthEvent = false

    async function initializeSession() {
      try {
        const { data } = await client.auth.getSession()

        if (isMounted && !receivedAuthEvent) {
          setSession(data.session)
        }
      } catch {
        if (isMounted && !receivedAuthEvent) {
          setSession(null)
        }
      } finally {
        if (isMounted && !receivedAuthEvent) {
          setLoading(false)
        }
      }
    }

    void initializeSession()

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        receivedAuthEvent = true
        setSession(nextSession)
        setLoading(false)
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [client])

  async function signIn(
    email: string,
    password: string,
  ): Promise<AuthResult> {
    try {
      const { error } = await client.auth.signInWithPassword({
        email,
        password,
      })

      return { error: error ? translateAuthError(error) : null }
    } catch (error) {
      return { error: translateAuthError(error) }
    }
  }

  async function signUp(
    email: string,
    password: string,
  ): Promise<AuthResult> {
    try {
      const { data, error } = await client.auth.signUp({ email, password })

      if (error) {
        if (isDuplicateRegistrationError(error)) {
          return { error: null, needsEmailConfirmation: true }
        }

        return { error: translateAuthError(error) }
      }

      return {
        error: null,
        needsEmailConfirmation: data.session === null,
      }
    } catch (error) {
      if (isDuplicateRegistrationError(error)) {
        return { error: null, needsEmailConfirmation: true }
      }

      return { error: translateAuthError(error) }
    }
  }

  async function signOut(): Promise<AuthResult> {
    try {
      const { error } = await client.auth.signOut()

      return { error: error ? translateAuthError(error) : null }
    } catch (error) {
      return { error: translateAuthError(error) }
    }
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// The provider and its required hook intentionally share this module.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }

  return context
}
