import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AuthContext from '../context/AuthContext.js'
import ProfilePage from './ProfilePage.jsx'

const user = {
  id: 'u1',
  name: 'Ana Costa',
  course: 'Eng. Informática',
  bio: '',
  skills: [{ name: 'React', level: 3 }],
  availability: [{ day: 'fri', period: 'morning' }],
}

function renderPage(updateUser = vi.fn()) {
  render(
    <AuthContext.Provider value={{ user, token: 'token', signOut: vi.fn(), updateUser }}>
      <ProfilePage />
    </AuthContext.Provider>,
  )

  return updateUser
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    globalThis.fetch = vi.fn(async (_url, options) => ({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ user: { ...user, ...JSON.parse(options.body) } }),
    }))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('mostra o cartão, o contador de competências ativas e a grelha', () => {
    renderPage()

    expect(screen.getByRole('heading', { name: 'Ana Costa' })).toBeTruthy()
    expect(screen.getByText('1 ativa')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Manhã de sexta' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('muda o nível e a disponibilidade e grava tudo num só pedido', async () => {
    const updateUser = renderPage()

    fireEvent.click(screen.getByRole('button', { name: /^Docker/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Tarde de segunda' }))

    expect(screen.getByText('2 ativas')).toBeTruthy()
    expect(globalThis.fetch).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(700)
    })

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const [url, options] = globalThis.fetch.mock.calls[0]
    expect(url).toBe('/api/users/me')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toEqual({
      skills: [
        { name: 'React', level: 3 },
        { name: 'Docker', level: 1 },
      ],
      availability: [
        { day: 'fri', period: 'morning' },
        { day: 'mon', period: 'afternoon' },
      ],
    })
    expect(updateUser).toHaveBeenCalled()
    expect(screen.getByText('Alterações guardadas')).toBeTruthy()
  })
})
