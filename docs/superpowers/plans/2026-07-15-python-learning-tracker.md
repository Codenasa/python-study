# Python Learning Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and publish a responsive Python learning tracker with email/password accounts, 12-week progress tracking, project milestones, weekly notes, and cross-device cloud sync.

**Architecture:** A React and TypeScript single-page app renders versioned curriculum data and uses Supabase Auth plus PostgreSQL for user-owned state. A small repository layer isolates Supabase calls, while Row Level Security provides the authoritative data boundary. UI updates optimistically and exposes explicit saving, saved, and retry states.

**Tech Stack:** React, TypeScript, Vite, React Router, Supabase JS, Vitest, Testing Library, CSS, Supabase PostgreSQL

---

## File Structure

Create the application under `python-learning-tracker/`.

- `src/app/App.tsx`: route composition and authenticated application shell.
- `src/app/AuthProvider.tsx`: Supabase session lifecycle and auth actions.
- `src/app/useLearningData.ts`: load and mutate the signed-in user's learning data.
- `src/data/curriculum.ts`: immutable 12-week curriculum and project definitions.
- `src/domain/types.ts`: shared curriculum and persisted-state types.
- `src/domain/progress.ts`: pure progress, current-week, and daily-task calculations.
- `src/lib/supabase.ts`: validated Supabase browser client.
- `src/lib/learningRepository.ts`: all task, project, profile, and note queries.
- `src/pages/AuthPage.tsx`: registration and login experience.
- `src/pages/DashboardPage.tsx`: overall progress and today's focus.
- `src/pages/RoadmapPage.tsx`: 12-week task checklist.
- `src/pages/ProjectsPage.tsx`: milestone status and notes.
- `src/pages/NotesPage.tsx`: weekly note editor with autosave.
- `src/components/LearningStartDialog.tsx`: edit the date used to calculate the current week.
- `src/components/RoadmapView.tsx`: presentational roadmap with testable task interactions.
- `src/components/NotesEditor.tsx`: presentational debounced weekly-note editor.
- `src/components/`: focused visual and interaction primitives.
- `src/styles/`: design tokens, global styles, layout, and page styles.
- `supabase/migrations/202607150001_initial_schema.sql`: tables, constraints, triggers, and RLS policies.
- `.env.example`: required public Supabase settings.
- `README.md`: local setup, Supabase setup, testing, build, and deployment.

### Task 1: Scaffold the React Application and Test Harness

**Files:**
- Create: `python-learning-tracker/`
- Modify: `python-learning-tracker/package.json`
- Modify: `python-learning-tracker/vite.config.ts`
- Create: `python-learning-tracker/src/test/setup.ts`
- Create: `python-learning-tracker/src/app/App.test.tsx`

- [ ] **Step 1: Scaffold the Vite project**

Run from `/Users/nasa/Documents/codex-project`:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm create vite@latest python-learning-tracker --template react-ts
```

Expected: Vite creates a React TypeScript application in `python-learning-tracker/`.

- [ ] **Step 2: Install runtime and test dependencies**

Run from `/Users/nasa/Documents/codex-project/python-learning-tracker`:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm install
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm add @supabase/supabase-js react-router-dom lucide-react @fontsource-variable/noto-sans-sc @fontsource/zcool-xiaowei
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm add -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

Expected: all commands exit with code 0 and `pnpm-lock.yaml` is created.

- [ ] **Step 3: Add test scripts and Vitest configuration**

Set these scripts in `package.json`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "preview": "vite preview"
  }
}
```

Replace `vite.config.ts` with:

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
  },
})
```

Create `src/test/setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 4: Write the failing application smoke test**

Create `src/app/App.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('renders the product name', () => {
    render(<App />)
    expect(screen.getByText('PyPath')).toBeInTheDocument()
  })
})
```

- [ ] **Step 5: Run the test and verify it fails**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
```

Expected: FAIL because `src/app/App.tsx` does not exist.

- [ ] **Step 6: Add the minimal application component**

Create `src/app/App.tsx`:

```tsx
export function App() {
  return <main>PyPath</main>
}
```

Update `src/main.tsx` to render `<App />`.

- [ ] **Step 7: Verify test and build**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm build
```

Expected: test PASS and production build succeeds.

- [ ] **Step 8: Commit**

```bash
git add python-learning-tracker
git commit -m "chore: scaffold Python learning tracker"
```

### Task 2: Define the Curriculum and Progress Domain

**Files:**
- Create: `python-learning-tracker/src/domain/types.ts`
- Create: `python-learning-tracker/src/domain/progress.test.ts`
- Create: `python-learning-tracker/src/domain/progress.ts`
- Create: `python-learning-tracker/src/data/curriculum.ts`
- Create: `python-learning-tracker/src/data/curriculum.test.ts`

- [ ] **Step 1: Define shared domain types**

Create `src/domain/types.ts`:

```ts
export type CurriculumTask = {
  id: string
  title: string
  detail: string
  suggestedDay: 1 | 2 | 3 | 4 | 5 | 6
}

export type CurriculumWeek = {
  number: number
  phase: '基础语法' | '完整程序' | '方向实践'
  title: string
  goal: string
  outcome: string
  tasks: CurriculumTask[]
}

export type LearningProject = {
  id: string
  phase: string
  title: string
  options: string[]
  description: string
}

export type TaskProgress = {
  taskId: string
  completed: boolean
  completedAt: string | null
  updatedAt: string
}

export type ProjectStatus = 'not_started' | 'in_progress' | 'completed'

export type ProjectProgress = {
  projectId: string
  status: ProjectStatus
  note: string
  updatedAt: string
}

export type WeeklyNote = {
  weekNumber: number
  content: string
  updatedAt: string
}

export type Profile = {
  displayName: string | null
  learningStartedOn: string
}
```

- [ ] **Step 2: Write failing progress calculation tests**

Create `src/domain/progress.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { calculateCompletion, getCurrentWeek, getSuggestedDay } from './progress'

describe('progress domain', () => {
  it('calculates completion as a rounded percentage', () => {
    expect(calculateCompletion(['a', 'b', 'c'], new Set(['a', 'c']))).toBe(67)
  })

  it('returns zero for an empty task list', () => {
    expect(calculateCompletion([], new Set())).toBe(0)
  })

  it('clamps the current week between 1 and 12', () => {
    expect(getCurrentWeek('2026-07-01', new Date('2026-07-01T12:00:00'))).toBe(1)
    expect(getCurrentWeek('2026-07-01', new Date('2026-07-15T12:00:00'))).toBe(3)
    expect(getCurrentWeek('2026-07-01', new Date('2027-01-01T12:00:00'))).toBe(12)
  })

  it('maps each seven-day cycle to six study days and one review day', () => {
    expect(getSuggestedDay('2026-07-01', new Date('2026-07-01T12:00:00'))).toBe(1)
    expect(getSuggestedDay('2026-07-01', new Date('2026-07-06T12:00:00'))).toBe(6)
    expect(getSuggestedDay('2026-07-01', new Date('2026-07-07T12:00:00'))).toBe(null)
  })
})
```

- [ ] **Step 3: Run the domain tests and verify they fail**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/domain/progress.test.ts
```

Expected: FAIL because `progress.ts` does not exist.

- [ ] **Step 4: Implement pure progress helpers**

Create `src/domain/progress.ts`:

```ts
const DAY_MS = 24 * 60 * 60 * 1000

function dayDistance(startDate: string, now: Date) {
  const start = new Date(`${startDate}T00:00:00`)
  const current = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.floor((current.getTime() - start.getTime()) / DAY_MS))
}

export function calculateCompletion(taskIds: string[], completedIds: Set<string>) {
  if (taskIds.length === 0) return 0
  const completed = taskIds.filter((id) => completedIds.has(id)).length
  return Math.round((completed / taskIds.length) * 100)
}

export function getCurrentWeek(startDate: string, now = new Date()) {
  return Math.min(12, Math.floor(dayDistance(startDate, now) / 7) + 1)
}

export function getSuggestedDay(startDate: string, now = new Date()) {
  const day = (dayDistance(startDate, now) % 7) + 1
  return day <= 6 ? (day as 1 | 2 | 3 | 4 | 5 | 6) : null
}
```

- [ ] **Step 5: Add complete curriculum validation**

Create `src/data/curriculum.ts` with exactly 12 weeks, 6 tasks per week, and stable task IDs using `w{week}-d{day}`. Use these weekly topics:

| Week | Phase | Title | Outcome |
|---|---|---|---|
| 1 | 基础语法 | 开启 Python 旅程 | 个人信息卡片 |
| 2 | 基础语法 | 条件与循环 | 猜数字游戏 |
| 3 | 基础语法 | 数据容器 | 成绩统计程序 |
| 4 | 基础语法 | 函数与拆分 | 命令行计算器 |
| 5 | 完整程序 | 文件与异常 | 文本日记 |
| 6 | 完整程序 | 面向对象 | 图书管理模型 |
| 7 | 完整程序 | 模块与工具 | 文件整理工具 |
| 8 | 完整程序 | SQLite 数据库 | 通讯录程序 |
| 9 | 方向实践 | 自动化入门 | CSV 批处理脚本 |
| 10 | 方向实践 | Web 与数据体验 | API 数据展示 |
| 11 | 方向实践 | 毕业项目冲刺 | 可运行项目 |
| 12 | 方向实践 | 测试与发布 | 项目说明与复盘 |

Export `curriculum`, `learningProjects`, `allTaskIds`, and `getWeek(number)`.

Use these exact task titles in day order:

| Week | Day 1 | Day 2 | Day 3 | Day 4 | Day 5 | Day 6 |
|---|---|---|---|---|---|---|
| 1 | 安装并运行 Python | 认识变量与赋值 | 数字和计算 | 字符串与格式化 | 输入与输出 | 完成个人信息卡片 |
| 2 | 布尔值与比较 | 编写条件判断 | 组合多个条件 | 使用 for 循环 | 使用 while 循环 | 完成猜数字游戏 |
| 3 | 创建和修改列表 | 遍历列表 | 使用字典 | 认识元组与集合 | 处理字符串 | 完成成绩统计程序 |
| 4 | 定义第一个函数 | 参数与返回值 | 默认参数 | 变量作用域 | 拆分重复代码 | 完成命令行计算器 |
| 5 | 读取文本文件 | 写入文本文件 | 使用 pathlib | 捕获常见异常 | 设计错误提示 | 完成文本日记 |
| 6 | 创建类和对象 | 属性与方法 | 初始化对象 | 类之间的协作 | 重构过程式代码 | 完成图书管理模型 |
| 7 | 导入标准库 | 拆分自定义模块 | 使用 pip | 创建虚拟环境 | 批量处理文件 | 完成文件整理工具 |
| 8 | 认识关系型数据库 | 创建 SQLite 表 | 插入和查询数据 | 更新和删除数据 | 封装数据库操作 | 完成通讯录程序 |
| 9 | 读取 CSV 数据 | 清洗表格字段 | 批量重命名文件 | 调用 HTTP API | 保存处理结果 | 完成 CSV 批处理脚本 |
| 10 | 理解请求与响应 | 解析 JSON 数据 | 体验 Flask 路由 | 体验 Pandas 表格 | 生成简单图表 | 完成 API 数据展示 |
| 11 | 选择毕业项目方向 | 写出功能清单 | 搭建项目骨架 | 完成核心功能 | 处理异常场景 | 得到可运行项目 |
| 12 | 编写基础测试 | 整理项目结构 | 补充使用说明 | 完成最终自测 | 发布或录制演示 | 完成学习复盘 |

Create `src/data/curriculum.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { allTaskIds, curriculum } from './curriculum'

describe('curriculum', () => {
  it('contains twelve six-day weeks with stable unique task ids', () => {
    expect(curriculum).toHaveLength(12)
    expect(curriculum.every((week) => week.tasks.length === 6)).toBe(true)
    expect(new Set(allTaskIds).size).toBe(72)
    expect(allTaskIds).toEqual(
      Array.from({ length: 12 }, (_, week) =>
        Array.from({ length: 6 }, (_, day) => `w${week + 1}-d${day + 1}`),
      ).flat(),
    )
  })
})
```

- [ ] **Step 6: Run domain tests**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/domain src/data
```

Expected: all domain and curriculum tests PASS.

- [ ] **Step 7: Commit**

```bash
git add python-learning-tracker/src/domain python-learning-tracker/src/data
git commit -m "feat: add twelve-week Python curriculum"
```

### Task 3: Create the Supabase Schema and Security Boundary

**Files:**
- Create: `python-learning-tracker/supabase/migrations/202607150001_initial_schema.sql`
- Create: `python-learning-tracker/.env.example`
- Create: `python-learning-tracker/src/lib/supabase.ts`
- Create: `python-learning-tracker/src/vite-env.d.ts`

- [ ] **Step 1: Create the database migration**

Create `supabase/migrations/202607150001_initial_schema.sql`:

```sql
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  learning_started_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.task_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, task_id)
);

create table public.project_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id text not null,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed')),
  note text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, project_id)
);

create table public.weekly_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_number integer not null check (week_number between 1 and 12),
  content text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, week_number)
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger task_progress_updated_at before update on public.task_progress
for each row execute function public.touch_updated_at();
create trigger project_progress_updated_at before update on public.project_progress
for each row execute function public.touch_updated_at();
create trigger weekly_notes_updated_at before update on public.weekly_notes
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.task_progress enable row level security;
alter table public.project_progress enable row level security;
alter table public.weekly_notes enable row level security;

create policy "profiles_select_own" on public.profiles
for select using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "task_progress_all_own" on public.task_progress
for all using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "project_progress_all_own" on public.project_progress
for all using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "weekly_notes_all_own" on public.weekly_notes
for all using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
```

- [ ] **Step 2: Add environment validation**

Create `.env.example`:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Create `src/lib/supabase.ts`:

```ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('缺少 Supabase 环境变量，请检查 .env.local')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

Add to `src/vite-env.d.ts`:

```ts
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

- [ ] **Step 3: Verify the migration in a Supabase development project**

Run the migration in the Supabase SQL editor, then execute:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

Expected: all four tables exist and `rowsecurity` is `true`.

- [ ] **Step 4: Verify cross-user isolation**

Create two test users. With each user's access token, query `task_progress`.

Expected: user A cannot select, update, or delete rows owned by user B.

- [ ] **Step 5: Commit**

```bash
git add python-learning-tracker/supabase python-learning-tracker/.env.example python-learning-tracker/src/lib python-learning-tracker/src/vite-env.d.ts
git commit -m "feat: add secure Supabase data model"
```

### Task 4: Implement Authentication and Protected Routing

**Files:**
- Create: `python-learning-tracker/src/app/AuthProvider.tsx`
- Create: `python-learning-tracker/src/app/ProtectedRoute.tsx`
- Create: `python-learning-tracker/src/pages/AuthPage.tsx`
- Create: `python-learning-tracker/src/pages/AuthPage.test.tsx`
- Modify: `python-learning-tracker/src/app/App.tsx`

- [ ] **Step 1: Write failing authentication page tests**

Create `src/pages/AuthPage.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthForm } from './AuthPage'

describe('AuthForm', () => {
  it('submits an email and password login', async () => {
    const signIn = vi.fn().mockResolvedValue({ error: null })
    render(<AuthForm signIn={signIn} signUp={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await userEvent.type(screen.getByLabelText('密码'), 'safe-password')
    await userEvent.click(screen.getByRole('button', { name: '登录' }))
    expect(signIn).toHaveBeenCalledWith('learner@example.com', 'safe-password')
  })

  it('shows a friendly authentication error', async () => {
    const signIn = vi.fn().mockResolvedValue({ error: '邮箱或密码不正确' })
    render(<AuthForm signIn={signIn} signUp={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('邮箱'), 'learner@example.com')
    await userEvent.type(screen.getByLabelText('密码'), 'wrong-password')
    await userEvent.click(screen.getByRole('button', { name: '登录' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('邮箱或密码不正确')
  })
})
```

- [ ] **Step 2: Run the tests and verify they fail**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/pages/AuthPage.test.tsx
```

Expected: FAIL because `AuthPage.tsx` does not exist.

- [ ] **Step 3: Implement the auth provider**

`AuthProvider.tsx` must:

- call `supabase.auth.getSession()` on mount;
- subscribe with `supabase.auth.onAuthStateChange`;
- expose `session`, `loading`, `signIn`, `signUp`, and `signOut`;
- translate invalid credentials, duplicate registration, short password, and network failures into Chinese messages;
- unsubscribe on unmount.

Use these action signatures:

```ts
type AuthResult = { error: string | null; needsEmailConfirmation?: boolean }

signIn(email: string, password: string): Promise<AuthResult>
signUp(email: string, password: string): Promise<AuthResult>
signOut(): Promise<void>
```

- [ ] **Step 4: Implement the page and protected route**

`AuthPage.tsx` exports a pure `AuthForm` that accepts the action signatures used by the test. The default `AuthPage` reads those actions from `useAuth()` and renders `AuthForm`. The form provides login/register tabs, validates non-empty email and an eight-character password, disables submission while pending, and displays email-confirmation guidance after registration.

`ProtectedRoute.tsx` must show a branded loading state while auth initializes, redirect signed-out users to `/auth`, and render children for signed-in users.

Update `App.tsx` with these routes:

```tsx
<Routes>
  <Route path="/auth" element={<AuthPage />} />
  <Route element={<ProtectedRoute />}>
    <Route element={<AppShell />}>
      <Route index element={<DashboardPage />} />
      <Route path="/roadmap" element={<RoadmapPage />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/notes" element={<NotesPage />} />
    </Route>
  </Route>
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes>
```

- [ ] **Step 5: Run authentication tests**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/pages/AuthPage.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add python-learning-tracker/src/app python-learning-tracker/src/pages/AuthPage*
git commit -m "feat: add email password authentication"
```

### Task 5: Build the Learning Data Repository and Sync State

**Files:**
- Create: `python-learning-tracker/src/lib/learningRepository.ts`
- Create: `python-learning-tracker/src/lib/learningRepository.test.ts`
- Create: `python-learning-tracker/src/app/useLearningData.ts`
- Create: `python-learning-tracker/src/components/SyncStatus.tsx`

- [ ] **Step 1: Write failing repository mapping tests**

Create `src/lib/learningRepository.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { buildTaskUpsert, mapTaskRow } from './learningRepository'

describe('learning repository mapping', () => {
  it('maps a database task row to the domain model', () => {
    expect(mapTaskRow({
      task_id: 'w1-d1',
      completed: true,
      completed_at: '2026-07-15T08:00:00Z',
      updated_at: '2026-07-15T08:00:00Z',
    })).toEqual({
      taskId: 'w1-d1',
      completed: true,
      completedAt: '2026-07-15T08:00:00Z',
      updatedAt: '2026-07-15T08:00:00Z',
    })
  })

  it('builds a deterministic upsert payload', () => {
    expect(buildTaskUpsert('user-1', 'w1-d1', true, '2026-07-15T08:00:00Z')).toEqual({
      user_id: 'user-1',
      task_id: 'w1-d1',
      completed: true,
      completed_at: '2026-07-15T08:00:00Z',
    })
  })
})
```

- [ ] **Step 2: Run repository tests and verify they fail**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/lib/learningRepository.test.ts
```

Expected: FAIL because repository functions do not exist.

- [ ] **Step 3: Implement repository functions**

Export:

```ts
type TaskProgressRow = {
  task_id: string
  completed: boolean
  completed_at: string | null
  updated_at: string
}

type TaskProgressInsert = {
  user_id: string
  task_id: string
  completed: boolean
  completed_at: string | null
}

mapTaskRow(row: TaskProgressRow): TaskProgress
buildTaskUpsert(
  userId: string,
  taskId: string,
  completed: boolean,
  now: string,
): TaskProgressInsert
loadLearningData(userId: string): Promise<{
  profile: Profile
  tasks: TaskProgress[]
  projects: ProjectProgress[]
  notes: WeeklyNote[]
}>

saveTaskProgress(userId: string, taskId: string, completed: boolean): Promise<TaskProgress>
saveProjectProgress(userId: string, value: Omit<ProjectProgress, 'updatedAt'>): Promise<ProjectProgress>
saveWeeklyNote(userId: string, weekNumber: number, content: string): Promise<WeeklyNote>
updateLearningStart(userId: string, learningStartedOn: string): Promise<Profile>
```

Use `upsert(..., { onConflict: 'user_id,task_id' })`, `user_id,project_id`, and `user_id,week_number` for the three state tables. Always select and map the persisted row after a write.

- [ ] **Step 4: Implement optimistic state management**

`useLearningData.ts` must:

- load all user data after a session becomes available;
- expose `loading`, `error`, `profile`, `tasks`, `projects`, and `notes`;
- expose `toggleTask`, `updateProject`, `updateNote`, `updateLearningStart`, and `retryPending`;
- update the UI before each write;
- store failed operations in a keyed pending map;
- expose a global state of `idle`, `saving`, `saved`, or `error`;
- replace optimistic timestamps with server timestamps after success.

`SyncStatus.tsx` renders:

```text
正在保存…
已同步
保存失败，点击重试
```

- [ ] **Step 5: Run repository and domain tests**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/lib src/domain src/data
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add python-learning-tracker/src/lib python-learning-tracker/src/app/useLearningData.ts python-learning-tracker/src/components/SyncStatus.tsx
git commit -m "feat: synchronize learning progress"
```

### Task 6: Build Dashboard, Roadmap, Projects, and Notes

**Files:**
- Create: `python-learning-tracker/src/components/AppShell.tsx`
- Create: `python-learning-tracker/src/components/ProgressRing.tsx`
- Create: `python-learning-tracker/src/components/WeekRail.tsx`
- Create: `python-learning-tracker/src/components/TaskCheck.tsx`
- Create: `python-learning-tracker/src/components/LearningStartDialog.tsx`
- Create: `python-learning-tracker/src/components/RoadmapView.tsx`
- Create: `python-learning-tracker/src/components/NotesEditor.tsx`
- Create: `python-learning-tracker/src/pages/DashboardPage.tsx`
- Create: `python-learning-tracker/src/pages/RoadmapPage.tsx`
- Create: `python-learning-tracker/src/pages/ProjectsPage.tsx`
- Create: `python-learning-tracker/src/pages/NotesPage.tsx`
- Create: `python-learning-tracker/src/components/RoadmapView.test.tsx`
- Create: `python-learning-tracker/src/components/NotesEditor.test.tsx`

- [ ] **Step 1: Write failing roadmap interaction test**

Create `src/components/RoadmapView.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RoadmapView } from './RoadmapView'

describe('RoadmapView', () => {
  it('toggles a task and announces saving', async () => {
    const toggleTask = vi.fn()
    render(
      <RoadmapView
        currentWeek={1}
        completedTaskIds={new Set()}
        toggleTask={toggleTask}
        syncState="saving"
      />,
    )
    await userEvent.click(screen.getByRole('checkbox', { name: /安装并运行 Python/ }))
    expect(toggleTask).toHaveBeenCalledWith('w1-d1', true)
    expect(screen.getByText('正在保存…')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Write failing note autosave test**

Create `src/components/NotesEditor.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NotesEditor } from './NotesEditor'

describe('NotesEditor', () => {
  it('autosaves the selected week after a short delay', async () => {
    vi.useFakeTimers()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const updateNote = vi.fn()
    render(<NotesEditor initialWeek={1} notes={[]} updateNote={updateNote} />)
    await user.type(screen.getByLabelText('第 1 周学习笔记'), '今天理解了变量。')
    await vi.advanceTimersByTimeAsync(600)
    expect(updateNote).toHaveBeenCalledWith(1, '今天理解了变量。')
    vi.useRealTimers()
  })
})
```

- [ ] **Step 3: Run page tests and verify they fail**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/components/RoadmapView.test.tsx src/components/NotesEditor.test.tsx
```

Expected: FAIL because the pages do not exist.

- [ ] **Step 4: Implement the application shell and dashboard**

`AppShell` provides desktop side navigation, mobile bottom navigation, product identity, sync status, and logout.

`DashboardPage` displays:

- overall completion percentage from all 72 task IDs;
- current week and its completion percentage;
- today's task selected by `suggestedDay`;
- counts for completed tasks and completed projects;
- a link to the most recently updated note;
- an empty/review-day state when `suggestedDay` is `null`.
- a settings action opening `LearningStartDialog`, which validates a date, calls `updateLearningStart`, and immediately recalculates the current week.

- [ ] **Step 5: Implement roadmap, projects, and notes**

`RoadmapPage` reads learning state and renders `RoadmapView`. `RoadmapView` expands the current week by default, renders all 12 weeks on a vertical rail, and calls `toggleTask(taskId, nextCompleted)`.

`ProjectsPage` renders all four milestones with a three-state selector and plain-text note. Save status and errors use `SyncStatus`.

`NotesPage` reads learning state and renders `NotesEditor`. `NotesEditor` provides week tabs, a labelled textarea, character count, and a 500 ms debounced save. Cancel the timer when changing week or unmounting, but flush changed content before switching.

- [ ] **Step 6: Run page tests**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test -- src/pages
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add python-learning-tracker/src/components python-learning-tracker/src/pages
git commit -m "feat: add learning dashboard and roadmap"
```

### Task 7: Apply the Visual System and Responsive Layout

**Files:**
- Create: `python-learning-tracker/src/styles/tokens.css`
- Create: `python-learning-tracker/src/styles/global.css`
- Create: `python-learning-tracker/src/styles/auth.css`
- Create: `python-learning-tracker/src/styles/learning.css`
- Modify: `python-learning-tracker/src/main.tsx`
- Modify: `python-learning-tracker/src/pages/*.tsx`
- Modify: `python-learning-tracker/src/components/*.tsx`

- [ ] **Step 1: Add fonts and global design tokens**

Import fonts and styles in `src/main.tsx`:

```ts
import '@fontsource-variable/noto-sans-sc'
import '@fontsource/zcool-xiaowei'
import './styles/tokens.css'
import './styles/global.css'
import './styles/auth.css'
import './styles/learning.css'
```

Create `tokens.css`:

```css
:root {
  --paper: #f6f0e4;
  --paper-deep: #eadfc9;
  --ink: #153044;
  --ink-soft: #526875;
  --accent: #df5b3f;
  --accent-warm: #f2b84b;
  --success: #2b7a62;
  --danger: #b83b35;
  --line: rgba(21, 48, 68, 0.16);
  --shadow: 0 22px 60px rgba(62, 48, 32, 0.13);
  --font-display: 'ZCOOL XiaoWei', serif;
  --font-body: 'Noto Sans SC Variable', sans-serif;
  --radius-small: 12px;
  --radius-large: 28px;
}
```

- [ ] **Step 2: Build the paper-workbook visual language**

Implement:

- a warm paper background with a subtle CSS dot-grid and oversized sun shape;
- dark blue typography with orange-red active states;
- large editorial page titles instead of generic dashboard headers;
- a vertical stitched route line for the 12-week roadmap;
- checkboxes that resemble stamped study marks;
- a restrained page-load reveal and staggered week entrance;
- visible focus states and reduced-motion support.

- [ ] **Step 3: Add responsive behavior**

At widths below `760px`:

- switch side navigation to a four-item bottom navigation;
- place today's task before summary statistics;
- use one-column page layouts;
- keep all tap targets at least 44 px;
- prevent horizontal scrolling at 320 px.

At widths above `1100px`:

- keep navigation fixed;
- use a two-column dashboard with the current week as the dominant region;
- cap reading width while allowing the roadmap rail to breathe.

- [ ] **Step 4: Verify accessibility and responsive layout**

Run the app and inspect at `320x700`, `390x844`, `768x1024`, and `1440x900`.

Expected:

- no clipped controls or horizontal scrollbar;
- keyboard focus is always visible;
- color is not the only completion indicator;
- reduced-motion users receive no entrance animation;
- labels remain associated with all inputs.

- [ ] **Step 5: Commit**

```bash
git add python-learning-tracker/src/styles python-learning-tracker/src/main.tsx python-learning-tracker/src/pages python-learning-tracker/src/components
git commit -m "feat: add responsive workbook visual design"
```

### Task 8: Complete Verification, Setup Documentation, and Deployment

**Files:**
- Modify: `python-learning-tracker/README.md`
- Create: `python-learning-tracker/vercel.json`
- Modify: `python-learning-tracker/.gitignore`

- [ ] **Step 1: Document local and Supabase setup**

`README.md` must include:

1. prerequisites and the bundled `pnpm` path;
2. dependency installation;
3. `.env.local` creation from `.env.example`;
4. migration execution in Supabase;
5. email/password provider configuration;
6. local development command;
7. test, lint, and build commands;
8. static hosting environment variables;
9. a two-account RLS verification procedure.

- [ ] **Step 2: Add deployment routing**

Create `vercel.json`:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Ensure `.gitignore` contains:

```gitignore
.env
.env.local
.env.*.local
dist
```

- [ ] **Step 3: Run the full verification suite**

Run:

```bash
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm test
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm lint
/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm build
```

Expected: all tests PASS, lint exits with code 0, and Vite produces `dist/`.

- [ ] **Step 4: Verify the real cloud flow**

With a configured Supabase project:

1. register user A and complete `w1-d1`;
2. sign in as user A in another browser and confirm the task is complete;
3. register user B and confirm user A's progress is absent;
4. disconnect the network, toggle a task, and confirm retry UI appears;
5. reconnect and retry, then refresh and confirm the state persists.

- [ ] **Step 5: Deploy the site**

Create a production deployment on Vercel, configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then add the production URL to Supabase Auth's allowed site and redirect URLs.

Expected: the public URL supports registration, login, refresh, protected routes, and cross-device sync.

- [ ] **Step 6: Commit**

```bash
git add python-learning-tracker
git commit -m "docs: add deployment and verification guide"
```

## Final Verification

- [ ] `pnpm test` passes.
- [ ] `pnpm lint` passes.
- [ ] `pnpm build` succeeds.
- [ ] Database tables have RLS enabled.
- [ ] Two-account isolation is verified.
- [ ] Registration, login, logout, refresh, and email confirmation states are verified.
- [ ] Task, project, and note state sync across two browser sessions.
- [ ] Failed writes expose a retry action.
- [ ] Mobile and desktop layouts are visually inspected.
- [ ] The production URL is recorded in `README.md`.
