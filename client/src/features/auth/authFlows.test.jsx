import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getStoredToken, storeToken } from '../../api/client.js'
import AuthProvider from '../../context/AuthProvider.jsx'
import ForgotPasswordForm from './ForgotPasswordForm.jsx'
import LoginForm from './LoginForm.jsx'
import ResetPasswordForm from './ResetPasswordForm.jsx'

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  }
}

function lastRequestBody() {
  return JSON.parse(globalThis.fetch.mock.calls.at(-1)[1].body)
}

beforeEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
  globalThis.fetch = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('storeToken', () => {
  it('guarda no localStorage só quando é para lembrar', () => {
    storeToken('longo', { remember: true })
    expect(window.localStorage.getItem('skillbridge.token')).toBe('longo')
    expect(window.sessionStorage.getItem('skillbridge.token')).toBeNull()

    storeToken('curto')
    expect(window.localStorage.getItem('skillbridge.token')).toBeNull()
    expect(window.sessionStorage.getItem('skillbridge.token')).toBe('curto')
    expect(getStoredToken()).toBe('curto')

    storeToken(null)
    expect(getStoredToken()).toBeNull()
  })
})

describe('LoginForm', () => {
  function renderLogin() {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginForm />} />
            <Route path="/app" element={<p>Dentro da app</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    )
  }

  function fillAndSubmit() {
    fireEvent.change(screen.getByLabelText('Email institucional'), { target: { value: 'Ana@Teste.pt' } })
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  }

  it('com "Lembrar neste dispositivo" pede sessão longa e guarda no localStorage', async () => {
    globalThis.fetch.mockResolvedValue(jsonResponse({ token: 'token-longo', user: { id: 'u1' } }))
    renderLogin()

    fireEvent.click(screen.getByLabelText('Lembrar neste dispositivo'))
    fillAndSubmit()

    await screen.findByText('Dentro da app')
    expect(lastRequestBody()).toEqual({ email: 'ana@teste.pt', password: 'password123', rememberMe: true })
    expect(window.localStorage.getItem('skillbridge.token')).toBe('token-longo')
  })

  it('sem a opção guarda a sessão só no sessionStorage', async () => {
    globalThis.fetch.mockResolvedValue(jsonResponse({ token: 'token-curto', user: { id: 'u1' } }))
    renderLogin()

    fillAndSubmit()

    await screen.findByText('Dentro da app')
    expect(lastRequestBody().rememberMe).toBe(false)
    expect(window.localStorage.getItem('skillbridge.token')).toBeNull()
    expect(window.sessionStorage.getItem('skillbridge.token')).toBe('token-curto')
  })

  it('tem o link para recuperar a senha', () => {
    renderLogin()

    expect(screen.getByRole('link', { name: 'Esqueceste-te da senha?' }).getAttribute('href')).toBe(
      '/recuperar-palavra-passe',
    )
  })
})

describe('ForgotPasswordForm', () => {
  it('envia o email e mostra a confirmação', async () => {
    globalThis.fetch.mockResolvedValue(jsonResponse({ message: 'ok' }))
    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email institucional'), { target: { value: ' Ana@Teste.pt ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link' }))

    expect(await screen.findByRole('status')).toBeTruthy()
    expect(globalThis.fetch.mock.calls[0][0]).toBe('/api/auth/forgot-password')
    expect(lastRequestBody()).toEqual({ email: 'ana@teste.pt' })
  })

  it('não chama a API com um email inválido', () => {
    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email institucional'), { target: { value: 'ana' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link' }))

    expect(screen.getByText('Introduz um email válido.')).toBeTruthy()
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })
})

describe('ResetPasswordForm', () => {
  function renderReset(url) {
    render(
      <MemoryRouter initialEntries={[url]}>
        <ResetPasswordForm />
      </MemoryRouter>,
    )
  }

  function submitNewPassword() {
    fireEvent.change(screen.getByLabelText('Senha nova'), { target: { value: 'nova-password' } })
    fireEvent.change(screen.getByLabelText('Confirmar senha nova'), { target: { value: 'nova-password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar senha nova' }))
  }

  it('sem token mostra que o link é inválido', () => {
    renderReset('/redefinir-palavra-passe')

    expect(screen.getByText(/inválido ou já expirou/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Pedir novo link' })).toBeTruthy()
  })

  it('envia o token e a senha nova e confirma a alteração', async () => {
    globalThis.fetch.mockResolvedValue(jsonResponse({ message: 'ok' }))
    renderReset('/redefinir-palavra-passe?token=abc123')

    submitNewPassword()

    expect(await screen.findByText(/A tua senha foi alterada/)).toBeTruthy()
    expect(lastRequestBody()).toEqual({ token: 'abc123', password: 'nova-password' })
  })

  it('mostra que o link expirou quando o servidor o recusa', async () => {
    globalThis.fetch.mockResolvedValue(jsonResponse({ error: 'Invalid or expired reset token' }, 400))
    renderReset('/redefinir-palavra-passe?token=velho')

    submitNewPassword()

    await waitFor(() => expect(screen.getByText(/inválido ou já expirou/)).toBeTruthy())
  })
})
