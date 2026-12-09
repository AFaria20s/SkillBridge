import { Navigate, Outlet } from 'react-router-dom'
import LoadingScreen from './LoadingScreen.jsx'
import StateMessage from './StateMessage.jsx'
import { useAuth } from '../hooks/useAuth.js'

export function ProtectedRoute() {
  const { isAuthenticated, isRestoring, restoreError, retryRestore } = useAuth()

  if (isRestoring) {
    return <LoadingScreen message="A carregar a tua sessão…" />
  }

  // sem rede ou servidor em baixo: a sessão continua guardada, só não deu para confirmar
  if (!isAuthenticated && restoreError) {
    return (
      <div className="page page--narrow restore-error">
        <StateMessage
          variant={restoreError.status === 0 ? 'offline' : 'error'}
          title="Não foi possível abrir a tua sessão"
          actions={
            <button type="button" className="button-primary" onClick={retryRestore}>
              Tentar novamente
            </button>
          }
        >
          {restoreError.status === 0
            ? 'Parece que estás sem ligação. Quando a internet voltar, tenta de novo.'
            : 'O servidor não respondeu como esperado. Tenta de novo daqui a pouco.'}
        </StateMessage>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
