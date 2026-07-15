import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { AuthPage } from '../pages/AuthPage'
import { DashboardPage } from '../pages/DashboardPage'
import { NotesPage } from '../pages/NotesPage'
import { ProjectsPage } from '../pages/ProjectsPage'
import { RoadmapPage } from '../pages/RoadmapPage'
import { AuthProvider } from './AuthProvider'
import { LearningDataProvider } from './LearningDataProvider'
import { ProtectedRoute } from './ProtectedRoute'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<ProtectedRoute />}>
            <Route
              element={
                <LearningDataProvider>
                  <AppShell />
                </LearningDataProvider>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="/roadmap" element={<RoadmapPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/notes" element={<NotesPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
