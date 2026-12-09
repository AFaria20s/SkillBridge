import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import LoadingScreen from './LoadingScreen.jsx'
import LandingPage from '../pages/LandingPage.jsx'

export function LandingEntry() {
  const { isAuthenticated, isRestoring } = useAuth()

  if (isRestoring) {
    return <LoadingScreen message="A carregar a tua sessão…" />
  }

  // A rota de login centraliza a entrada na aplicação e encaminha sessões válidas para /app.
  if (isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <LandingPage />
}

export default LandingEntry
