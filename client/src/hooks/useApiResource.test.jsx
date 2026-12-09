import { act, renderHook, waitFor } from '@testing-library/react'
import { useCallback } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client.js'
import AuthContext from '../context/AuthContext.js'
import { useApiResource } from './useApiResource.js'

function renderResource(load, signOut = vi.fn()) {
  const wrapper = ({ children }) => (
    <AuthContext.Provider value={{ signOut }}>{children}</AuthContext.Provider>
  )

  return renderHook(
    ({ id }) => {
      const stableLoad = useCallback(() => load(id), [id])
      return useApiResource(stableLoad)
    },
    { wrapper, initialProps: { id: 'a' } },
  )
}

describe('useApiResource', () => {
  it('passa de loading para os dados', async () => {
    const { result } = renderResource(async (id) => ({ id }))

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.data).toEqual({ id: 'a' }))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('mostra o erro e volta a tentar com reload', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new ApiError('falhou', { status: 500 }))
      .mockResolvedValueOnce({ ok: true })
    const { result } = renderResource(load)

    await waitFor(() => expect(result.current.error).toBeInstanceOf(ApiError))

    act(() => result.current.reload())

    await waitFor(() => expect(result.current.data).toEqual({ ok: true }))
    expect(result.current.error).toBeNull()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('termina a sessão num 401', async () => {
    const signOut = vi.fn()
    renderResource(async () => {
      throw new ApiError('expirou', { status: 401 })
    }, signOut)

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1))
  })

  it('esquece os dados antigos quando o recurso muda', async () => {
    let resolveSecond
    const load = vi.fn((id) =>
      id === 'a' ? Promise.resolve({ id }) : new Promise((resolve) => { resolveSecond = resolve }),
    )
    const { result, rerender } = renderResource(load)

    await waitFor(() => expect(result.current.data).toEqual({ id: 'a' }))

    rerender({ id: 'b' })
    expect(result.current.data).toBeUndefined()
    expect(result.current.isLoading).toBe(true)

    await waitFor(() => expect(load).toHaveBeenCalledWith('b'))
    await act(async () => resolveSecond({ id: 'b' }))
    expect(result.current.data).toEqual({ id: 'b' })
  })
})
