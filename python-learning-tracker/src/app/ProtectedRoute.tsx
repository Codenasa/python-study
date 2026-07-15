import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthProvider'

export function ProtectedRoute() {
  const { loading, session } = useAuth()

  if (loading) {
    return (
      <main
        aria-live="polite"
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#f4efe6',
          color: '#183153',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <strong style={{ fontSize: '2rem', letterSpacing: '-0.04em' }}>
            PyPath
          </strong>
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
