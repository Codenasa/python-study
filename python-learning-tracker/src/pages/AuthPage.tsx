import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth, type AuthResult } from '../app/AuthProvider'

interface AuthFormProps {
  onAuthenticated?: () => void
  signIn: (email: string, password: string) => Promise<AuthResult>
  signUp: (email: string, password: string) => Promise<AuthResult>
}

type AuthMode = 'signIn' | 'signUp'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthForm({
  onAuthenticated,
  signIn,
  signUp,
}: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)

  function selectMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError(null)
    setConfirmation(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setConfirmation(null)

    if (!email.trim()) {
      setError('请输入邮箱地址。')
      return
    }

    if (!emailPattern.test(email)) {
      setError('请输入有效的邮箱地址。')
      return
    }

    if (password.length < 8) {
      setError('密码至少需要 8 个字符。')
      return
    }

    setPending(true)

    try {
      const result =
        mode === 'signIn'
          ? await signIn(email, password)
          : await signUp(email, password)

      if (result.error) {
        setError(result.error)
        return
      }

      if (mode === 'signUp' && result.needsEmailConfirmation) {
        setConfirmation('确认邮件已发送，请前往邮箱完成验证。')
        return
      }

      onAuthenticated?.()
    } catch {
      setError('认证操作失败，请稍后重试。')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story" aria-labelledby="auth-brand">
        <p className="auth-kicker">12 周 Python 成长路线</p>
        <h1 id="auth-brand">PyPath</h1>
        <p className="auth-lead">
          把每一次练习、项目和复盘，连成一条看得见的进步路径。
        </p>
        <div className="auth-code" aria-hidden="true">
          <span>week = 1</span>
          <span>while curiosity:</span>
          <span>&nbsp;&nbsp;week += practice</span>
        </div>
      </section>

      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-card">
          <p className="auth-eyebrow">继续你的学习</p>
          <h2 id="auth-title">
            {mode === 'signIn' ? '欢迎回来' : '创建学习档案'}
          </h2>

          <div className="auth-tabs" role="tablist" aria-label="认证方式">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signIn'}
              className={mode === 'signIn' ? 'is-active' : undefined}
              disabled={pending}
              onClick={() => selectMode('signIn')}
            >
              登录
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signUp'}
              className={mode === 'signUp' ? 'is-active' : undefined}
              disabled={pending}
              onClick={() => selectMode('signUp')}
            >
              注册
            </button>
          </div>

          <form noValidate onSubmit={(event) => void handleSubmit(event)}>
            <label htmlFor="auth-email">邮箱</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              disabled={pending}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />

            <label htmlFor="auth-password">密码</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={
                mode === 'signIn' ? 'current-password' : 'new-password'
              }
              placeholder="至少 8 个字符"
              required
              minLength={8}
              disabled={pending}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />

            {error ? (
              <p className="auth-message auth-error" role="alert">
                {error}
              </p>
            ) : null}
            {confirmation ? (
              <p className="auth-message auth-success" role="status">
                {confirmation}
              </p>
            ) : null}

            <button className="auth-submit" type="submit" disabled={pending}>
              {pending
                ? mode === 'signIn'
                  ? '正在登录...'
                  : '正在注册...'
                : mode === 'signIn'
                  ? '登录账户'
                  : '创建账户'}
            </button>
          </form>

          <p className="auth-footnote">
            {mode === 'signIn'
              ? '使用你的邮箱和密码继续学习。'
              : '注册后可能需要先完成邮箱验证。'}
          </p>
        </div>
      </section>
    </main>
  )
}

export function AuthPage() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  return (
    <AuthForm
      onAuthenticated={() => navigate('/', { replace: true })}
      signIn={signIn}
      signUp={signUp}
    />
  )
}

export default AuthPage
