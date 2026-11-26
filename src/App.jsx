import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { ContentProvider } from './context/ContentContext.jsx'
import { MetricsProvider } from './context/MetricsContext.jsx'
import ProtectedRoute from './components/shared/ProtectedRoute.jsx'
import Portfolio from './pages/Portfolio.jsx'

// Admin screens are not part of the landing page bundle.
const Admin = lazy(() => import('./pages/Admin.jsx'))
const Login = lazy(() => import('./components/admin/Login.jsx'))

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Suspense fallback={<div className="min-h-screen bg-[#050307]" />}>
          <Routes>
            <Route
              path="/"
              element={
                <ContentProvider>
                  <MetricsProvider>
                    <Portfolio />
                  </MetricsProvider>
                </ContentProvider>
              }
            />
            <Route path="/admin/login" element={<Login />} />
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </ThemeProvider>
  )
}
