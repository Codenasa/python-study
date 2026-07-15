# Registration Response Normalization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Normalize duplicate registration into the same non-enumerating email-confirmation result as a successful `session:null` registration without swallowing real errors.

**Architecture:** Keep the behavior in `AuthProvider.signUp`, where Supabase responses become the public `AuthResult` contract. Detect duplicate-registration errors only in the sign-up path, and leave `AuthForm` unchanged because its existing success/confirmation branch already provides the required text and no-navigation behavior.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, Supabase Auth.

---

### Task 1: Add provider regression tests

**Files:**
- Modify: `/Users/nasa/Documents/codex-project/.worktrees/python-learning-tracker/python-learning-tracker/src/pages/AuthPage.test.tsx:247-471`

- [ ] **Step 1: Add a result probe that exposes the complete `AuthResult`**

Render the provider action probe with `JSON.stringify(result)` so tests can
compare both `error` and `needsEmailConfirmation`, not only the displayed
fallback value.

- [ ] **Step 2: Add the failing duplicate-result cases**

For normal registration, configure `signUp` to return
`{ data: { session: null, user: session.user }, error: null }`. For duplicate
registration, configure the same response data with an error whose message is
`User already registered` or `duplicate user record`. Assert all three flows
render the exact JSON result:

```ts
{ error: null, needsEmailConfirmation: true }
```

- [ ] **Step 3: Add real-error preservation cases**

Keep the existing weak-password case and add a sign-up network failure case.
Assert each result has the translated non-null error and does not become an
email-confirmation success.

- [ ] **Step 4: Run the provider-focused tests**

Run:

```bash
PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm test -- src/pages/AuthPage.test.tsx
```

Expected: the new duplicate-result assertions fail because duplicate responses
currently return a non-null translated error.

### Task 2: Add provider-backed UI regression tests

**Files:**
- Modify: `/Users/nasa/Documents/codex-project/.worktrees/python-learning-tracker/python-learning-tracker/src/pages/AuthPage.test.tsx:1-235`

- [ ] **Step 1: Add an AuthForm harness backed by `useAuth`**

Render `AuthForm` with the provider's `signUp` function and an
`onAuthenticated` spy, using the existing registration controls and injected
fake client.

- [ ] **Step 2: Compare normal and duplicate registration UI behavior**

Run the normal `session:null`, `User already registered`, and
`duplicate user record` scenarios through the same harness. Assert each shows
the exact status text `确认邮件已发送，请前往邮箱完成验证。` and that
`onAuthenticated` is never called.

- [ ] **Step 3: Run the focused UI tests**

Run:

```bash
PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm test -- src/pages/AuthPage.test.tsx
```

Expected: duplicate scenarios fail before the provider implementation changes.

### Task 3: Normalize duplicate registration at the provider boundary

**Files:**
- Modify: `/Users/nasa/Documents/codex-project/.worktrees/python-learning-tracker/python-learning-tracker/src/app/AuthProvider.tsx:30-185`

- [ ] **Step 1: Add a sign-up-specific duplicate predicate**

Use the existing safe error-message extraction and lower-case matching for
`duplicate`, `already registered`, and `already been registered`.

- [ ] **Step 2: Normalize returned and thrown duplicate errors**

In `signUp`, return `{ error: null, needsEmailConfirmation: true }` for a
matching response error and for a matching caught exception. Keep the existing
`data.session === null` success behavior and translate all other errors.

- [ ] **Step 3: Remove duplicate mapping from the generic translator**

Do not let `translateAuthError` turn duplicate messages into a
registration-specific message for sign-in or sign-out.

- [ ] **Step 4: Run the focused tests**

Run:

```bash
PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm test -- src/pages/AuthPage.test.tsx
```

Expected: all auth provider and UI regression tests pass.

### Task 4: Run complete verification and inspect the change

**Files:**
- Verify: `/Users/nasa/Documents/codex-project/.worktrees/python-learning-tracker/python-learning-tracker`

- [ ] **Step 1: Run all tests**

```bash
PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm test
```

- [ ] **Step 2: Run lint**

```bash
PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm lint
```

- [ ] **Step 3: Run build**

```bash
PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH" pnpm build
```

- [ ] **Step 4: Check the final diff**

```bash
git diff --check
git status --short
git diff -- python-learning-tracker/src/app/AuthProvider.tsx python-learning-tracker/src/pages/AuthPage.test.tsx
```

- [ ] **Step 5: Commit the verified implementation**

```bash
git add docs/superpowers/specs/2026-07-15-registration-response-normalization-design.md \
  docs/superpowers/plans/2026-07-15-registration-response-normalization.md \
  python-learning-tracker/src/app/AuthProvider.tsx \
  python-learning-tracker/src/pages/AuthPage.test.tsx
git commit -m "fix: normalize registration responses"
```
