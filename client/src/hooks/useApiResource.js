import { useCallback, useEffect, useState } from 'react'
import { isAuthError } from '../utils/errors.js'
import { useAuth } from './useAuth.js'

const INITIAL_RESULT = { load: null, reloadCount: -1, data: undefined, error: null }

/**
 * Carrega dados da API com estados de loading, erro e "tentar de novo".
 *
 * `load` tem de vir de um useCallback: quando muda (ex.: outro projectId) o hook
 * volta a carregar e esquece os dados antigos, para nunca mostrar o recurso errado.
 * Com keepPreviousData os dados antigos ficam no ecrã enquanto chegam os novos (ex.: filtros).
 * Um 401 termina a sessão (o ProtectedRoute leva para o login).
 */
export function useApiResource(load, { keepPreviousData = false } = {}) {
  const { signOut } = useAuth()
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState(INITIAL_RESULT)

  useEffect(() => {
    let cancelled = false

    Promise.resolve()
      .then(load)
      .then((data) => {
        if (!cancelled) {
          setResult({ load, reloadCount, data, error: null })
        }
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        if (isAuthError(error)) {
          signOut()
          return
        }

        setResult((current) => ({
          load,
          reloadCount,
          data: current.load === load || keepPreviousData ? current.data : undefined,
          error,
        }))
      })

    return () => {
      cancelled = true
    }
  }, [load, reloadCount, signOut, keepPreviousData])

  const reload = useCallback(() => {
    setReloadCount((count) => count + 1)
  }, [])

  // atualização local depois de uma ação (ex.: marcar uma notificação como lida)
  const setData = useCallback((updater) => {
    setResult((current) => ({
      ...current,
      data: typeof updater === 'function' ? updater(current.data) : updater,
    }))
  }, [])

  const isCurrent = result.load === load
  const isSettled = isCurrent && result.reloadCount === reloadCount
  const data = isCurrent || keepPreviousData ? result.data : undefined

  return {
    data,
    error: isSettled ? result.error : null,
    // a primeira carga deste recurso ainda não terminou
    isLoading: data === undefined && !isSettled,
    // já há dados no ecrã, mas está a atualizar
    isRefreshing: data !== undefined && !isSettled,
    reload,
    setData,
  }
}

export default useApiResource
