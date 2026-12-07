import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthProvider from '../../context/AuthProvider.jsx'
import LoginForm from './LoginForm.jsx'
import RegisterForm from './RegisterForm.jsx'
import VerifyEmailStatus from './VerifyEmailStatus.jsx'

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  }
}

function requestTo(index) {
  const [url, options] = globalThis.fetch.mock.calls[index]
  return { url, body: options?.body ? JSON.parse(options.body) : undefined }
}

function renderWithAuth(element, path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="*" element={element} />
          <Route path="/app" element={<p>Dentro da app</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
  globalThis.fetch = vi.fn()
})

describe('RegisterForm', () => {
  function fillAndSubmit() {
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText('Email institucional'), { target: { value: 'Ana@Teste.pt' } })
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'password123' } })
    fireEvent.change(screen.getByLabelText('Confirmar senha'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
  }

  it('depois de criar a conta pede para confirmar o email, sem entrar na app', async () => {
    globalThis.fetch.mockResolvedValue(jsonResponse({ message: 'ok', email: 'ana@teste.pt' }, 201))
    renderWithAuth(<RegisterForm />)

    fillAndSubmit()

    expect(await screen.findByText(/Enviámos um link de confirmação/)).toBeTruthy()
    expect(screen.getByText('ana@teste.pt')).toBeTruthy()
    expect(screen.queryByText('Dentro da app')).toBeNull()
    expect(window.localStorage.getItem('skillbridge.token')).toBeNull()
    expect(window.sessionStorage.getItem('skillbridge.token')).toBeNull()
  })

  it('deixa reenviar o email de confirmação', async () => {
    globalThis.fetch
      .mockResolvedValueOnce(jsonResponse({ message: 'ok', email: 'ana@teste.pt' }, 201))
      .mockResolvedValueOnce(jsonResponse({ message: 'ok' }))
    renderWithAuth(<RegisterForm />)

    fillAndSubmit()
    fireEvent.click(await screen.findByRole('button', { name: 'Reenviar email de confirmação' }))

    expect(await screen.findByText(/Enviámos um novo link de confirmação/)).toBeTruthy()
    expect(requestTo(1)).toEqual({
      url: '/api/auth/resend-verification',
      body: { email: 'ana@teste.pt' },
    })
  })
})

describe('LoginForm com a conta por confirmar', () => {
  it('explica o que falta e deixa reenviar o email', async () => {
    globalThis.fetch
      .mockResolvedValueOnce(
        jsonResponse({ error: 'Email not verified', code: 'EMAIL_NOT_VERIFIED' }, 403),
      )
      .mockResolvedValueOnce(jsonResponse({ message: 'ok' }))
    renderWithAuth(<LoginForm />)

    fireEvent.change(screen.getByLabelText('Email institucional'), { target: { value: 'ana@teste.pt' } })
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText(/Ainda não confirmaste o teu email/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar email de confirmação' }))

    expect(await screen.findByText(/Enviámos um novo link de confirmação/)).toBeTruthy()
    expect(requestTo(1).body).toEqual({ email: 'ana@teste.pt' })
  })
})

describe('VerifyEmailStatus', () => {
  function renderVerify(path) {
    render(
      <MemoryRouter initialEntries={[path]}>
        <VerifyEmailStatus />
      </MemoryRouter>,
    )
  }

  it('confirma o email com o token do link', async () => {
    globalThis.fetch.mockResolvedValue(jsonResponse({ message: 'Email verified' }))
    renderVerify('/verificar-email?token=token-valido')

    expect(screen.getByText('A confirmar o teu email…')).toBeTruthy()
    expect(await screen.findByText(/Email confirmado!/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')).toBe('/login')
    expect(requestTo(0)).toEqual({ url: '/api/auth/verify-email', body: { token: 'token-valido' } })
  })

  it('com um link usado ou expirado deixa pedir um novo', async () => {
    globalThis.fetch.mockResolvedValue(
      jsonResponse({ error: 'Invalid or expired verification token' }, 400),
    )
    renderVerify('/verificar-email?token=token-velho')

    expect(await screen.findByText(/inválido ou já expirou/)).toBeTruthy()
    expect(screen.getByLabelText('Email institucional')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reenviar email de confirmação' })).toBeTruthy()
  })

  it('sem token mostra logo o aviso, sem chamar o servidor', () => {
    renderVerify('/verificar-email')

    expect(screen.getByText(/inválido ou já expirou/)).toBeTruthy()
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })
})
