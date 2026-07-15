import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthProvider'

export function ProtectedRoute() {
  const { loading, session } = useAuth()

  if (loading) {
    return (
      <main
        className="page-state page-state--loading"
        aria-live="polite"
      >
        <div className="page-state__content">
          <strong className="page-state__brand">PyPath</strong>
          <p>正在准备你的学习路径...</p>
        </div>
      </main>
    )
  }

  if (!session) {
    return <Navigate to="/auth" replace />
  }

  return <Outlet />
}
