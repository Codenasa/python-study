import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../app/AuthProvider'
import { useLearningDataContext } from '../app/LearningDataProvider'
import { SyncStatus } from './SyncStatus'

const navigation = [
  { to: '/', label: '首页', end: true },
  { to: '/roadmap', label: '路线', end: false },
  { to: '/projects', label: '项目', end: false },
  { to: '/notes', label: '笔记', end: false },
] as const

function NavigationLinks() {
  return navigation.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        isActive ? 'app-nav__link is-active' : 'app-nav__link'
      }
    >
      {item.label}
    </NavLink>
  ))
}

export function AppShell() {
  const { signOut } = useAuth()
  const { retryPending, syncState } = useLearningDataContext()
  const [signOutError, setSignOutError] = useState<string | null>(null)

  async function handleSignOut() {
    setSignOutError(null)
    const result = await signOut()
    setSignOutError(result.error)
  }

  return (
    <div className="app-shell">
      <aside className="app-shell__sidebar">
        <NavLink className="app-shell__brand" to="/" aria-label="PyPath 首页">
          <span className="app-shell__brand-mark" aria-hidden="true">
            Py
          </span>
          <span>
            <strong>PyPath</strong>
            <small>十二周 Python 学习手册</small>
          </span>
        </NavLink>

        <nav className="app-nav app-nav--desktop" aria-label="主导航">
          <NavigationLinks />
        </nav>

        <div className="app-shell__account">
          <div className="app-shell__sync">
            <SyncStatus state={syncState} onRetry={retryPending} />
          </div>
          {signOutError ? (
            <p className="app-shell__error" role="alert">
              {signOutError}
            </p>
          ) : null}
          <button type="button" onClick={() => void handleSignOut()}>
            退出登录
          </button>
        </div>
      </aside>

      <main className="app-shell__main">
        <Outlet />
      </main>

      <nav className="app-nav app-nav--mobile" aria-label="移动导航">
        <NavigationLinks />
      </nav>
    </div>
  )
}
