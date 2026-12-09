import { Navigate, Outlet } from 'react-router-dom'
import LoadingScreen from './LoadingScreen.jsx'
import { useAuth } from '../hooks/useAuth.js'

export function GuestRoute() {
  const { isAuthenticated, isRestoring } = useAuth()

  if (isRestoring) {
    return <LoadingScreen message="A carregar a tua sessão…" />
  }

  if (isAuthenticated) {
    return <Navigate to="/app" replace />
  }

  return <Outlet />
}

export default GuestRoute
