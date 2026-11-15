import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AuthContext from './AuthContext.js'
import {
  fetchCurrentUser,
  login as loginRequest,
  register as registerRequest,
} from '../api/auth.js'
import { getStoredToken, storeToken } from '../api/client.js'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [isRestoring, setIsRestoring] = useState(() => Boolean(getStoredToken()))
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
      .catch(() => {
        if (!cancelled) {
          storeToken(null)
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoring(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [token])

  const startSession = useCallback((payload) => {
    skipValidationRef.current = true
    storeToken(payload.token)
    setToken(payload.token)
    setUser(payload.user)
    return payload.user
  }, [])

  const signIn = useCallback(
    async (credentials) => startSession(await loginRequest(credentials)),
    [startSession],
  )

  const signUp = useCallback(
    async (details) => startSession(await registerRequest(details)),
    [startSession],
  )

  const signOut = useCallback(() => {
    skipValidationRef.current = true
    storeToken(null)
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user),
      isRestoring,
      signIn,
      signOut,
      signUp,
    }),
    [user, token, isRestoring, signIn, signOut, signUp],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
