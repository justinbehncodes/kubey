import { createBrowserRouter, Navigate } from 'react-router-dom'
import App from './App'
import HomePage from './pages/HomePage'
import InsightsPage from './pages/InsightsPage'
import { ComparisonPage } from './pages/ComparisonPage'
import { ClusterDetailPage } from './pages/ClusterDetailPage'
import NotFoundPage from './pages/NotFoundPage'
import SettingsPage from './pages/SettingsPage'
import AdminPage from './pages/AdminPage'
import { LoginPage, ProtectedRoute, AuthCallback, SetupRoute } from './components/auth'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      // Public routes
      {
        path: 'login',
        element: <LoginPage />
      },
      {
        path: 'setup',
        element: <SetupRoute />
      },
      {
        path: 'auth/callback/:provider',
        element: <AuthCallback />
      },
      // Protected routes
      {
        element: <ProtectedRoute />,
        children: [
          {
            index: true,
            element: <Navigate to="/home" replace />
          },
          {
            path: 'home',
            element: <HomePage />
          },
          {
            path: 'insights',
            element: <InsightsPage />
          },
          {
            path: 'cluster/:id',
            element: <ClusterDetailPage />
          },
          {
            path: 'compare',
            element: <ComparisonPage />
          },
          {
            path: 'settings',
            element: <SettingsPage />
          },
          {
            path: 'admin',
            element: <AdminPage />
          },
        ],
      },
      // Error routes
      {
        path: 'not-found',
        element: <NotFoundPage />
      },
      {
        path: '*',
        element: <Navigate to="/not-found" replace />
      }
    ],
  }
])
