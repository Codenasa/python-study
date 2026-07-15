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
      <style>{authPageStyles}</style>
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

const authPageStyles = `
  :root {
    font-family: "Noto Sans SC Variable", sans-serif;
    color: #16253d;
    background: #f2eadc;
    font-synthesis: none;
  }

  * {
    box-sizing: border-box;
  }

  body {
    margin: 0;
  }

  button,
  input {
    font: inherit;
  }

  .auth-page {
    min-height: 100vh;
    display: grid;
    grid-template-columns: minmax(0, 1.08fr) minmax(420px, 0.92fr);
    background:
      radial-gradient(circle at 15% 20%, rgba(244, 160, 77, 0.22), transparent 26rem),
      #f2eadc;
  }

  .auth-story {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: clamp(3rem, 8vw, 8rem);
    color: #f8f3e8;
    background:
      linear-gradient(145deg, rgba(16, 43, 67, 0.96), rgba(20, 71, 78, 0.92)),
      #17364c;
  }

  .auth-story::after {
    content: "";
    position: absolute;
    right: -8rem;
    bottom: -10rem;
    width: 28rem;
    height: 28rem;
    border: 1px solid rgba(248, 243, 232, 0.2);
    border-radius: 50%;
    box-shadow:
      0 0 0 3rem rgba(248, 243, 232, 0.04),
      0 0 0 7rem rgba(248, 243, 232, 0.03);
  }

  .auth-kicker,
  .auth-eyebrow {
    margin: 0 0 1rem;
    color: #e89a52;
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }

  .auth-story h1 {
    margin: 0;
    font-family: "ZCOOL XiaoWei", serif;
    font-size: clamp(4.6rem, 10vw, 8.4rem);
    font-weight: 400;
    line-height: 0.9;
    letter-spacing: -0.055em;
  }

  .auth-lead {
    max-width: 32rem;
    margin: 2rem 0 0;
    font-size: clamp(1.1rem, 2vw, 1.45rem);
    line-height: 1.8;
  }

  .auth-code {
    width: min(100%, 29rem);
    display: grid;
    gap: 0.55rem;
    margin-top: 3.5rem;
    padding: 1.25rem 1.5rem;
    border: 1px solid rgba(248, 243, 232, 0.14);
    border-radius: 1rem;
    color: #f6c893;
    background: rgba(5, 21, 31, 0.38);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.88rem;
  }

  .auth-panel {
    display: grid;
    place-items: center;
    padding: clamp(2rem, 7vw, 6rem);
  }

  .auth-card {
    width: min(100%, 29rem);
  }

  .auth-card h2 {
    margin: 0;
    font-family: "ZCOOL XiaoWei", serif;
    font-size: clamp(2.4rem, 5vw, 3.5rem);
    font-weight: 400;
    line-height: 1.15;
  }

  .auth-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.35rem;
    margin: 2.4rem 0 2rem;
    padding: 0.35rem;
    border: 1px solid #d4c8b7;
    border-radius: 0.8rem;
    background: rgba(255, 255, 255, 0.42);
  }

  .auth-tabs button {
    border: 0;
    border-radius: 0.55rem;
    padding: 0.72rem;
    color: #687384;
    background: transparent;
    cursor: pointer;
  }

  .auth-tabs button.is-active {
    color: #fffaf2;
    background: #17364c;
    box-shadow: 0 0.4rem 1rem rgba(23, 54, 76, 0.16);
  }

  .auth-card form {
    display: grid;
  }

  .auth-card label {
    margin: 0 0 0.55rem;
    font-size: 0.9rem;
    font-weight: 700;
  }

  .auth-card input {
    width: 100%;
    margin-bottom: 1.3rem;
    border: 1px solid #cbbdac;
    border-radius: 0.75rem;
    padding: 0.9rem 1rem;
    color: #16253d;
    outline: none;
    background: rgba(255, 255, 255, 0.68);
    transition:
      border-color 160ms ease,
      box-shadow 160ms ease;
  }

  .auth-card input:focus {
    border-color: #cf7338;
    box-shadow: 0 0 0 3px rgba(207, 115, 56, 0.16);
  }

  .auth-card input:disabled,
  .auth-card button:disabled {
    cursor: wait;
    opacity: 0.62;
  }

  .auth-message {
    margin: 0 0 1rem;
    border-left: 3px solid;
    padding: 0.75rem 0.9rem;
    border-radius: 0.25rem 0.65rem 0.65rem 0.25rem;
    font-size: 0.9rem;
    line-height: 1.55;
  }

  .auth-error {
    border-color: #b74736;
    color: #8d3025;
    background: #f8dfd9;
  }

  .auth-success {
    border-color: #2d765c;
    color: #205c47;
    background: #dcecdf;
  }

  .auth-submit {
    border: 0;
    border-radius: 0.75rem;
    padding: 0.95rem 1.2rem;
    color: #fffaf2;
    background: #cf7338;
    box-shadow: 0 0.7rem 1.5rem rgba(154, 75, 29, 0.2);
    cursor: pointer;
    font-weight: 800;
  }

  .auth-submit:not(:disabled):hover {
    background: #b95f2b;
  }

  .auth-footnote {
    margin: 1.3rem 0 0;
    color: #6e736f;
    font-size: 0.82rem;
    line-height: 1.6;
    text-align: center;
  }

  @media (max-width: 800px) {
    .auth-page {
      grid-template-columns: 1fr;
    }

    .auth-story {
      min-height: 18rem;
      padding: 2.5rem 1.5rem;
    }

    .auth-story h1 {
      font-size: 4.4rem;
    }

    .auth-lead {
      margin-top: 1rem;
      font-size: 1rem;
    }

    .auth-code {
      display: none;
    }

    .auth-panel {
      padding: 2.5rem 1.25rem 3.5rem;
    }
  }
`
