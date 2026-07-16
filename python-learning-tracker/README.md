# PyPath

PyPath 是一个使用 React、TypeScript、Vite 和 Supabase 构建的 Python 学习进度追踪器。

## 先决条件

- Node.js `>=20.19.0`
- pnpm `11.7.0`
- 本 Codex 环境的 bundled pnpm 路径：
  `/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback/pnpm`

本 Codex 环境可先执行以下 shell 初始化命令：

```bash
export PATH="/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/nasa/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
```

执行后即可直接使用下文的 `pnpm` 命令。

## 初始化

```bash
pnpm install
cp .env.example .env.local
```

在 `.env.local` 中填写 Supabase 项目的公开客户端配置：

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

不要把真实环境变量提交到版本库。

## Supabase 设置

1. 在 Supabase 新建项目。
2. 打开 SQL Editor，将
   `supabase/migrations/202607150001_initial_schema.sql` 的完整内容粘贴并执行。
3. 在 Authentication 的 Providers 页面启用 Email/Password。
4. 在 Email Provider 设置中关闭 `Confirm email`。本项目使用邮箱和密码直接注册；
   注册成功后 Supabase 会立即创建登录会话并进入学习应用，不发送确认邮件。
5. 在 Authentication 的 URL Configuration 中配置：
   - 本地阶段的 Site URL：`http://localhost:5173`
   - 部署后的 Site URL：`https://pypath-learning.vercel.app`
   - Redirect URLs：
     `http://localhost:5173/**` 和
     `https://pypath-learning.vercel.app/**`
6. 从项目 API 设置中复制 Project URL 和公开 anon key，分别写入
   `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY`。

## 本地开发

```bash
pnpm dev
```

默认访问地址为 `http://localhost:5173`。

## 验证

```bash
pnpm test
pnpm test:e2e
pnpm lint
pnpm build
```

`pnpm test:e2e` 使用本机安装的 Google Chrome
（Playwright 配置为 `channel: 'chrome'`），运行前请确认 Chrome 可用。

## Vercel 静态部署

当前生产 URL：`https://pypath-learning.vercel.app`

1. 在 Vercel 导入仓库，并将项目根目录指向本应用目录。
2. Framework Preset 选择 Vite，Node.js 选择 `20.x`。
3. Install Command 使用 `pnpm install`，Build Command 使用 `pnpm build`，
   Output Directory 使用 `dist`。
4. 在 Preview 和 Production 环境添加
   `VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`。
5. 部署后验证首页及 `/roadmap`、`/projects`、`/notes` 直接访问和刷新均正常。
   `vercel.json` 会将 SPA 路由统一回写到 `index.html`。
6. 当前生产站点已部署在 `https://pypath-learning.vercel.app`，且 Supabase
   的 Site URL 与 Redirect URLs 已按该域名配置。

## 双账号 RLS 与恢复验收

### 浏览器会话

1. 创建账号 A、B，并在 Supabase Authentication 的 Users 页面记录两个 UUID。
2. 会话 A1 登录账号 A，勾选一个路线任务、修改一个项目状态或备注，并写一条周记；
   每项操作都等待页面显示“已同步”。
3. 在无痕窗口或另一浏览器会话 A2 登录账号 A。新会话完成加载后应看到 A1 的修改；
   已打开的会话可刷新后确认。
4. 在 A2 退出账号 A，再登录账号 B。B 不应看到 A 的任务、项目或周记数据。

### SQL 越权检查

在 SQL Editor 中先以账号 B 的身份模拟读取，以下查询应全部返回 `0` 行：

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '<B_USER_UUID>', true);

select * from public.profiles where id = '<A_USER_UUID>';
select * from public.task_progress where user_id = '<A_USER_UUID>';
select * from public.project_progress where user_id = '<A_USER_UUID>';
select * from public.weekly_notes where user_id = '<A_USER_UUID>';
rollback;
```

再单独执行以下写入，预期因 RLS 返回 `42501` 或 row-level security 错误：

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '<B_USER_UUID>', true);

insert into public.task_progress (user_id, task_id, completed)
values ('<A_USER_UUID>', 'rls-cross-user-check', true);
rollback;
```

### REST API 越权检查

从账号 B 的已登录浏览器会话取得 `access_token`（Chrome DevTools →
Application → Local Storage，找到 `sb-...-auth-token` 条目并复制其中的
`access_token`），设置以下 shell 变量：

```bash
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_ANON_KEY="your-public-anon-key"
A_USER_UUID="<A_USER_UUID>"
printf "请输入账号 B 的 access token："
IFS= read -r -s B_ACCESS_TOKEN
printf "\n"
```

不要记录、粘贴到命令中或提交真实的 `access_token`。

B 查询 A 的任务必须得到空数组：

```bash
curl -sS \
  "$SUPABASE_URL/rest/v1/task_progress?user_id=eq.$A_USER_UUID&select=*" \
  -H "apikey: $SUPABASE_ANON_KEY" \
  -H "Authorization: Bearer $B_ACCESS_TOKEN"
```

B 尝试给 A 写入数据必须返回非 `2xx`，并包含 RLS 或 `42501` 错误：

```bash
curl -i -sS -X POST "$SUPABASE_URL/rest/v1/task_progress" \
  -H "apikey: $SUPABASE_ANON_KEY" \
  -H "Authorization: Bearer $B_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d "{\"user_id\":\"$A_USER_UUID\",\"task_id\":\"rls-api-check\",\"completed\":true}"

unset B_ACCESS_TOKEN
```

### 断网重试与持久化

1. 在账号 A 会话中等待“已同步”，再通过浏览器开发者工具将 Network 切为 Offline。
2. 修改一个任务、项目或周记，等待出现“保存失败，点击重试”。此时不要刷新页面，
   因为待重试操作保存在当前会话内存中。
3. 恢复网络并点击“重试”，等待状态重新变为“已同步”。
4. 刷新当前页面，并在另一个账号 A 会话中重新加载；两处都应看到恢复后写入的数据，
   从而确认数据已持久化到 Supabase。
