import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import { AuthPage } from '../pages/AuthPage'
import { AuthProvider } from './AuthProvider'
import { ProtectedRoute } from './ProtectedRoute'

function ProtectedPlaceholder({ title }: { title: string }) {
  return (
    <main
      style={{
        minHeight: '100vh',
        padding: '3rem',
        color: '#183153',
        background: '#f4efe6',
      }}
    >
      <strong style={{ fontSize: '1.5rem' }}>PyPath</strong>
      <h1>{title}</h1>
      <p>学习空间正在准备中。</p>
    </main>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<ProtectedPlaceholder title="学习总览" />} />
            <Route
              path="/roadmap"
              element={<ProtectedPlaceholder title="学习路线" />}
            />
            <Route
              path="/projects"
              element={<ProtectedPlaceholder title="项目实践" />}
            />
            <Route
              path="/notes"
              element={<ProtectedPlaceholder title="学习笔记" />}
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
