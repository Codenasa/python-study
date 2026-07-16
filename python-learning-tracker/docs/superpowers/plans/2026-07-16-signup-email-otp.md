# 注册邮箱验证码 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将注册邮箱确认从链接改为 6 位验证码，同时保留现有邮箱+密码登录。

**Architecture:** `AuthProvider` 封装 Supabase `verifyOtp`/`resend`，`AuthForm` 在注册确认后切换到独立验证码状态。Supabase Confirm signup 邮件模板显示 `{{ .Token }}`；会话仍由现有 `onAuthStateChange` 统一维护。

**Tech Stack:** React 19、TypeScript、Vitest、Testing Library、Supabase JS、Vite、Vercel。

---

## 文件范围

- Modify: `src/app/AuthProvider.tsx`
  - 暴露 `verifySignupCode` 和 `resendSignupCode`。
  - 扩展注入客户端类型，统一翻译验证码错误。
- Modify: `src/pages/AuthPage.tsx`
  - 增加验证码状态和验证码表单。
  - 注册成功后进入验证码流程，验证成功后调用 `onAuthenticated`。
- Modify: `src/pages/AuthPage.test.tsx`
  - 覆盖验证码页面、输入校验、验证成功和重发行为。
- Modify: `src/styles/auth.css`
  - 为验证码说明、输入框和辅助操作增加响应式样式。
- Modify: `README.md`
  - 更新 Supabase 邮件确认说明和 Confirm signup 模板配置。
- Modify: `src/pages/AuthPage.test.tsx`
  - 当前认证 Provider 和表单测试都集中在这个文件，新增 Supabase 方法的注入测试也放在这里。

## Task 1: 为认证 Provider 增加失败测试

**Files:**
- Modify: `src/pages/AuthPage.test.tsx`

- [ ] **Step 1: 扩展测试 mock 和 fake client 类型**

在 `authMocks` 中加入：

```ts
verifyOtp: vi.fn(),
resend: vi.fn(),
```

在 `FakeAuthOverrides` 和 `createFakeClient` 的 `auth` 对象中加入同名方法，并在 `beforeEach` 中设置：

```ts
authMocks.verifyOtp.mockResolvedValue({
  data: { session: null, user: null },
  error: null,
})
authMocks.resend.mockResolvedValue({ error: null })
```

- [ ] **Step 2: 写 Provider 的失败测试**

增加 `AuthActionProbe` 的验证和重发按钮，调用：

```ts
void verifySignupCode('learner@example.com', '123456').then(setResult)
void resendSignupCode('learner@example.com').then(setResult)
```

增加两个测试，分别断言：

```ts
expect(authMocks.verifyOtp).toHaveBeenCalledWith({
  email: 'learner@example.com',
  token: '123456',
  type: 'signup',
})
expect(authMocks.resend).toHaveBeenCalledWith({
  type: 'signup',
  email: 'learner@example.com',
})
```

- [ ] **Step 3: 运行测试确认按预期失败**

Run:

```bash
export PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
pnpm vitest run src/pages/AuthPage.test.tsx
```

Expected: FAIL，因为 `AuthProvider` 尚未暴露 `verifySignupCode`/`resendSignupCode`，且客户端接口尚未包含对应 Supabase 方法。

## Task 2: 实现认证 Provider

**Files:**
- Modify: `src/app/AuthProvider.tsx`
- Test: `src/pages/AuthPage.test.tsx`

- [ ] **Step 1: 扩展认证接口**

将 `AuthContextValue` 增加：

```ts
verifySignupCode: (email: string, token: string) => Promise<AuthResult>
resendSignupCode: (email: string) => Promise<AuthResult>
```

将 `AuthClient.auth` 的 `Pick` 增加：

```ts
| 'verifyOtp'
| 'resend'
```

- [ ] **Step 2: 增加验证码错误翻译**

在 `translateAuthError` 中加入以下判断：

```ts
if (
  message.includes('otp') ||
  message.includes('token') ||
  message.includes('expired')
) {
  return '验证码无效或已过期，请检查后重试或重新发送。'
}

if (message.includes('rate limit') || message.includes('too many')) {
  return '操作过于频繁，请稍后再试。'
}
```

保留现有登录、密码、网络和通用错误文案。

- [ ] **Step 3: 实现两个 Provider 方法**

在 `signUp` 后增加：

```ts
async function verifySignupCode(
  email: string,
  token: string,
): Promise<AuthResult> {
  try {
    const { error } = await client.auth.verifyOtp({
      email,
      token,
      type: 'signup',
    })

    return { error: error ? translateAuthError(error) : null }
  } catch (error) {
    return { error: translateAuthError(error) }
  }
}

async function resendSignupCode(email: string): Promise<AuthResult> {
  try {
    const { error } = await client.auth.resend({
      type: 'signup',
      email,
    })

    return { error: error ? translateAuthError(error) : null }
  } catch (error) {
    return { error: translateAuthError(error) }
  }
}
```

在 Provider value 中暴露这两个方法。

- [ ] **Step 4: 运行 Provider 测试确认通过**

Run:

```bash
export PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
pnpm vitest run src/pages/AuthPage.test.tsx
```

Expected: Provider 新增测试和既有认证测试全部 PASS。

## Task 3: 为验证码表单写失败测试

**Files:**
- Modify: `src/pages/AuthPage.test.tsx`

- [ ] **Step 1: 更新 AuthForm 的注入 props**

在所有 `AuthForm` 渲染中加入：

```ts
verifySignupCode={vi.fn().mockResolvedValue({ error: null })}
resendSignupCode={vi.fn().mockResolvedValue({ error: null })}
```

在 `AuthRegistrationFormProbe` 中从 `useAuth()` 取出相同两个方法并传给 `AuthForm`。

- [ ] **Step 2: 将旧的确认提示测试改成验证码视图测试**

注册返回 `{ error: null, needsEmailConfirmation: true }` 后，断言：

```ts
expect(await screen.findByRole('heading', { name: '输入邮箱验证码' }))
  .toBeInTheDocument()
expect(screen.getByLabelText('邮箱验证码')).toBeInTheDocument()
expect(screen.getByText('验证码已发送到 learner@example.com。')).toBeInTheDocument()
expect(onAuthenticated).not.toHaveBeenCalled()
```

- [ ] **Step 3: 增加输入校验测试**

在验证码视图输入 `12345` 并提交，断言验证函数没有调用，且页面显示：

```ts
expect(verifySignupCode).not.toHaveBeenCalled()
expect(screen.getByRole('alert')).toHaveTextContent(
  '请输入 6 位数字验证码。',
)
```

- [ ] **Step 4: 增加验证成功测试**

让 `verifySignupCode` 返回 `{ error: null }`，输入 `123456` 后提交，断言：

```ts
expect(verifySignupCode).toHaveBeenCalledWith(
  'learner@example.com',
  '123456',
)
expect(onAuthenticated).toHaveBeenCalledOnce()
```

- [ ] **Step 5: 增加重发测试**

点击验证码视图中的“重新发送验证码”，断言：

```ts
expect(resendSignupCode).toHaveBeenCalledWith('learner@example.com')
expect(await screen.findByRole('status')).toHaveTextContent(
  '新的验证码已发送，请检查邮箱。',
)
```

- [ ] **Step 6: 运行测试确认按预期失败**

Run:

```bash
export PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
pnpm vitest run src/pages/AuthPage.test.tsx
```

Expected: FAIL，因为当前表单仍只有注册/登录视图，没有验证码 props、字段或验证动作。

## Task 4: 实现 AuthForm 验证码流程

**Files:**
- Modify: `src/pages/AuthPage.tsx`
- Test: `src/pages/AuthPage.test.tsx`

- [ ] **Step 1: 扩展 AuthForm props 和状态**

增加 props：

```ts
verifySignupCode: (email: string, token: string) => Promise<AuthResult>
resendSignupCode: (email: string) => Promise<AuthResult>
```

增加状态：

```ts
const [verificationEmail, setVerificationEmail] = useState<string | null>(null)
const [verificationCode, setVerificationCode] = useState('')
```

当注册返回 `needsEmailConfirmation` 时，保存 `email.trim()` 到 `verificationEmail`，清空验证码，并显示成功状态。

- [ ] **Step 2: 拆分登录/注册提交和验证码提交**

新增 `handleVerificationSubmit`：

```ts
async function handleVerificationSubmit(
  event: FormEvent<HTMLFormElement>,
) {
  event.preventDefault()
  setError(null)
  setConfirmation(null)

  if (!/^\d{6}$/.test(verificationCode)) {
    setError('请输入 6 位数字验证码。')
    return
  }

  setPending(true)
  try {
    const result = await verifySignupCode(
      verificationEmail ?? '',
      verificationCode,
    )

    if (result.error) {
      setError(result.error)
      return
    }

    onAuthenticated?.()
  } catch {
    setError('认证操作失败，请稍后重试。')
  } finally {
    setPending(false)
  }
}
```

新增 `handleResendCode`，调用 `resendSignupCode(verificationEmail)`；成功显示“新的验证码已发送，请检查邮箱。”，失败显示 `AuthResult.error`。

- [ ] **Step 3: 添加验证码视图**

当 `verificationEmail` 非空时，在原认证表单位置渲染：

```tsx
<div className="auth-verification">
  <p className="auth-eyebrow">邮箱验证</p>
  <h2 id="auth-title">输入邮箱验证码</h2>
  <p className="auth-verification-copy">
    验证码已发送到 {verificationEmail}。
  </p>
  <form noValidate onSubmit={(event) => void handleVerificationSubmit(event)}>
    <label htmlFor="auth-verification-code">邮箱验证码</label>
    <input
      id="auth-verification-code"
      name="verification-code"
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      pattern="[0-9]{6}"
      required
      disabled={pending}
      value={verificationCode}
      onChange={(event) =>
        setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))
      }
    />
    {error ? <p className="auth-message auth-error" role="alert">{error}</p> : null}
    {confirmation ? <p className="auth-message auth-success" role="status">{confirmation}</p> : null}
    <button className="auth-submit" type="submit" disabled={pending}>
      {pending ? '正在验证...' : '验证邮箱'}
    </button>
  </form>
  <button
    className="auth-secondary"
    type="button"
    disabled={pending}
    onClick={() => void handleResendCode()}
  >
    重新发送验证码
  </button>
  <button
    className="auth-text-button"
    type="button"
    disabled={pending}
    onClick={() => {
      setVerificationEmail(null)
      setVerificationCode('')
      setError(null)
      setConfirmation(null)
    }}
  >
    返回修改邮箱
  </button>
</div>
```

验证码视图不显示密码输入框，避免用户误以为需要再次注册。

- [ ] **Step 4: 保持登录/注册视图行为**

将 `selectMode` 扩展为清除 `verificationEmail` 和 `verificationCode`。原登录成功、注册直接返回 session、错误提示和按钮 loading 行为保持不变。

- [ ] **Step 5: 运行表单测试确认通过**

Run:

```bash
export PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
pnpm vitest run src/pages/AuthPage.test.tsx
```

Expected: AuthForm 和 AuthProvider 测试全部 PASS。

## Task 5: 样式与文档

**Files:**
- Modify: `src/styles/auth.css`
- Modify: `README.md`

- [ ] **Step 1: 添加验证码辅助样式**

在 `auth.css` 增加：

```css
.auth-verification-copy {
  margin: var(--space-5) 0 var(--space-7);
  color: var(--color-ink-soft);
  line-height: 1.7;
}

.auth-secondary,
.auth-text-button {
  width: 100%;
  margin-top: var(--space-4);
  background: transparent;
  box-shadow: none;
}

.auth-secondary {
  border-color: var(--color-line-strong);
  color: var(--color-accent-deep);
}

.auth-text-button {
  border: 0;
  color: var(--color-ink-soft);
  font-size: 0.85rem;
}
```

验证码输入沿用 `.auth-card input` 的基础样式，并将字体间距交给现有设计系统，不新增页面级断点。

- [ ] **Step 2: 更新 README 的 Supabase 设置**

将“用户必须点击邮件链接”改成验证码流程，并增加 Confirm signup 模板示例：

```html
<h2>验证你的 PyPath 邮箱</h2>
<p>请输入下面的验证码完成注册：</p>
<p style="font-size: 32px; font-weight: 700; letter-spacing: 8px;">
  {{ .Token }}
</p>
<p>如果这不是你的操作，可以忽略这封邮件。</p>
```

明确保存模板后，生产注册页面才会收到验证码邮件；本地和生产都保持 Confirm email 开启。

- [ ] **Step 3: 运行 lint 和构建**

Run:

```bash
export PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
pnpm lint
pnpm build
```

Expected: 两个命令退出码为 0。

## Task 6: 云端配置、部署和生产验收

**Files:**
- Modify: Supabase Authentication > Email Templates > Confirm signup（云端配置）
- Deploy: 已关联的 Vercel 项目 `pypath-learning`

- [ ] **Step 1: 更新 Supabase Confirm signup 模板**

在已登录的 Supabase 项目 `japrvxerrspqvtmhohkz` 中打开 Authentication > Email Templates > Confirm signup，将主要邮件内容改为 Task 5 的验证码模板并保存。

- [ ] **Step 2: 部署当前分支**

使用现有 Vercel 项目链接和已配置的生产环境变量部署，确认部署状态为 `READY`，生产域名保持 `https://pypath-learning.vercel.app`。

- [ ] **Step 3: 生产注册验收**

使用一次性测试邮箱注册，确认：

1. 页面出现“输入邮箱验证码”和 6 位验证码输入框。
2. 邮件正文显示 `{{ .Token }}` 生成的 6 位数字，不依赖确认链接。
3. 输入 `12345` 时前端阻止请求并显示 6 位校验提示。
4. 输入错误 6 位验证码时显示错误且不进入学习页。
5. 点击“重新发送验证码”后收到新邮件，新验证码验证成功并进入 `/`。
6. 登出后仍可使用原邮箱+密码登录。

- [ ] **Step 4: 运行完整验证**

Run sequentially to avoid Playwright cleaning `test-results` while ESLint scans it:

```bash
export PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
pnpm test
pnpm test:e2e
pnpm lint
pnpm build
```

Expected: all commands exit with code 0; existing tests remain green.

- [ ] **Step 5: Commit implementation**

```bash
git add src/app/AuthProvider.tsx src/pages/AuthPage.tsx src/pages/AuthPage.test.tsx src/styles/auth.css README.md
git commit -m "feat: confirm signup with email otp"
```

## Self-Review Checklist

- Spec coverage: Provider API, form state, validation, resend, error handling, styling, README, Supabase template, deployment, and production acceptance each have a task.
- Placeholder scan completed; no unresolved markers or unspecified edge-case instructions remain.
- Type consistency: `verifySignupCode(email, token)` and `resendSignupCode(email)` are used consistently in Provider, AuthForm, probes, and tests.
