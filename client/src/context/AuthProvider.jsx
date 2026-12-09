import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AuthContext from './AuthContext.js'
import {
  fetchCurrentUser,
  login as loginRequest,
  register as registerRequest,
} from '../api/auth.js'
import { ApiError, getStoredToken, storeToken } from '../api/client.js'

// só estas respostas significam que o token já não serve; falhas de rede ou do servidor não
function isInvalidSession(error) {
  return error instanceof ApiError && [401, 403, 404].includes(error.status)
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [isRestoring, setIsRestoring] = useState(() => Boolean(getStoredToken()))
  // falha temporária a restaurar a sessão (ex.: sem rede); o token fica guardado para tentar de novo
  const [restoreError, setRestoreError] = useState(null)
  const [restoreAttempt, setRestoreAttempt] = useState(0)
  const skipValidationRef = useRef(false)

  useEffect(() => {
    const shouldSkip = skipValidationRef.current
    skipValidationRef.current = false

    if (shouldSkip || !token) {
      return undefined
    }

    let cancelled = false

    fetchCurrentUser(token)
      .then((payload) => {
        if (!cancelled) {
          setUser(payload.user)
        }
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        if (isInvalidSession(error)) {
          storeToken(null)
          setToken(null)
          setUser(null)
          return
        }

        setRestoreError(error)
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoring(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [token, restoreAttempt])

  const retryRestore = useCallback(() => {
    setRestoreError(null)
    setIsRestoring(true)
    setRestoreAttempt((attempt) => attempt + 1)
  }, [])

  const startSession = useCallback((payload, { remember = false } = {}) => {
    skipValidationRef.current = true
    storeToken(payload.token, { remember })
    setToken(payload.token)
    setUser(payload.user)
    return payload.user
  }, [])

  const signIn = useCallback(
    async (credentials) =>
      startSession(await loginRequest(credentials), { remember: Boolean(credentials.rememberMe) }),
    [startSession],
  )

  // o registo não inicia sessão: a conta só fica ativa depois de confirmar o email
  const signUp = useCallback((details) => registerRequest(details), [])

  const signOut = useCallback(() => {
    skipValidationRef.current = true
    storeToken(null)
    setToken(null)
    setUser(null)
    setRestoreError(null)
  }, [])

  // usado depois de gravar o perfil, para o resto da app ver os dados novos
  const updateUser = useCallback((nextUser) => {
    setUser(nextUser)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user),
      isRestoring,
      restoreError,
      retryRestore,
      signIn,
      signOut,
      signUp,
      updateUser,
    }),
    [user, token, isRestoring, restoreError, retryRestore, signIn, signOut, signUp, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
