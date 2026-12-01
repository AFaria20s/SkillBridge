import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthContext from '../context/AuthContext.js'
import UserProfilePage from './UserProfilePage.jsx'

const me = { id: 'me', name: 'Ana Costa' }

function mockFetch(status, payload) {
  globalThis.fetch = vi.fn(async () => ({
    ok: status < 400,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => payload,
  }))
}

function renderAt(path) {
  render(
    <AuthContext.Provider value={{ user: me, token: 'token', signOut: vi.fn() }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/app/utilizadores/:userId" element={<UserProfilePage />} />
          <Route path="/app/perfil" element={<p>O meu perfil</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('UserProfilePage', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn()
  })

  it('mostra o perfil de outra pessoa só para leitura', async () => {
    mockFetch(200, {
      user: {
        id: 'u2',
        name: 'Bruno Lima',
        course: 'Design',
        skills: [{ name: 'Figma', level: 2 }],
        availability: [{ day: 'tue', period: 'afternoon' }],
      },
    })

    renderAt('/app/utilizadores/u2')

    expect(await screen.findByRole('heading', { name: 'Bruno Lima' })).toBeTruthy()
    expect(globalThis.fetch.mock.calls[0][0]).toBe('/api/users/u2')
    expect(screen.getByText('1 ativa')).toBeTruthy()
    expect(screen.getByText('Intermédio')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Tarde de terça: disponível' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull()
    expect(screen.queryByRole('button', { name: /de segunda/ })).toBeNull()
  })

  it('avisa quando o utilizador não existe', async () => {
    mockFetch(404, { error: 'User not found' })

    renderAt('/app/utilizadores/u404')

    expect((await screen.findByRole('alert')).textContent).toMatch(/não existe/)
  })

  it('redireciona para o meu perfil quando o id é o meu', () => {
    renderAt('/app/utilizadores/me')

    expect(screen.getByText('O meu perfil')).toBeTruthy()
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })
})
