import { Navigate, Outlet } from 'react-router-dom'
import LoadingScreen from './LoadingScreen.jsx'
import { useAuth } from '../hooks/useAuth.js'

export function ProtectedRoute() {
  const { isAuthenticated, isRestoring } = useAuth()

  if (isRestoring) {
    return <LoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
