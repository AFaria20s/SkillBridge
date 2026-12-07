import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../src/app.js'
import { resetRateLimits } from '../src/middleware/rateLimit.js'
import { registerUser } from './helpers.js'

vi.mock('../src/services/mailer.js', () => ({
  sendPasswordResetEmail: vi.fn(),
  sendMail: vi.fn(),
  sendEmailVerificationEmail: vi.fn(),
}))

beforeEach(async () => {
  // regista os utilizadores com os limites desligados e só depois os liga
  await resetRateLimits()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

function enableLimits() {
  vi.stubEnv('RATE_LIMIT_DISABLED', 'false')
}

function post(path, body) {
  return request(app).post(path).send(body)
}

async function repeat(times, makeRequest) {
  const responses = []

  for (let index = 0; index < times; index += 1) {
    responses.push(await makeRequest(index))
  }

  return responses
}

describe('rate limit do login', () => {
  it('bloqueia à 11.ª tentativa falhada em 15 minutos', async () => {
    await registerUser('Ana')
    enableLimits()

    const failures = await repeat(10, () =>
      post('/api/auth/login', { email: 'ana@teste.pt', password: 'password-errada' }),
    )
    const blocked = await post('/api/auth/login', { email: 'ana@teste.pt', password: 'password123' })

    expect(failures.every((response) => response.status === 401)).toBe(true)
    expect(blocked.status).toBe(429)
    expect(blocked.body.error).toBe('Too many requests, please try again later')
    expect(blocked.body.retryAfterSeconds).toBeGreaterThan(0)
    expect(blocked.headers['retry-after']).toBeDefined()
  })

  it('não conta os logins que correm bem', async () => {
    await registerUser('Ana')
    enableLimits()

    const logins = await repeat(15, () =>
      post('/api/auth/login', { email: 'ana@teste.pt', password: 'password123' }),
    )

    expect(logins.every((response) => response.status === 200)).toBe(true)
  })
})

describe('rate limit do registo', () => {
  it('permite 5 contas por hora a partir do mesmo IP', async () => {
    enableLimits()

    const accounts = await repeat(5, (index) =>
      post('/api/auth/register', { name: `Pessoa ${index}`, email: `p${index}@teste.pt`, password: 'password123' }),
    )
    const blocked = await post('/api/auth/register', {
      name: 'Pessoa 6',
      email: 'p6@teste.pt',
      password: 'password123',
    })

    expect(accounts.every((response) => response.status === 201)).toBe(true)
    expect(blocked.status).toBe(429)
  })
})

describe('rate limit da recuperação de senha', () => {
  it('limita a 3 pedidos por hora para o mesmo email', async () => {
    await registerUser('Ana')
    enableLimits()

    const allowed = await repeat(3, () => post('/api/auth/forgot-password', { email: 'ana@teste.pt' }))
    const blocked = await post('/api/auth/forgot-password', { email: 'ANA@teste.pt' })

    expect(allowed.every((response) => response.status === 200)).toBe(true)
    expect(blocked.status).toBe(429)
  })

  it('limita o reenvio do email de confirmação a 3 por hora por email', async () => {
    enableLimits()

    const allowed = await repeat(3, () => post('/api/auth/resend-verification', { email: 'ana@teste.pt' }))
    const blocked = await post('/api/auth/resend-verification', { email: 'ana@teste.pt' })

    expect(allowed.every((response) => response.status === 200)).toBe(true)
    expect(blocked.status).toBe(429)
  })

  it('o limite por email não depende de o email existir', async () => {
    enableLimits()

    await repeat(3, () => post('/api/auth/forgot-password', { email: 'ninguem@teste.pt' }))
    const blocked = await post('/api/auth/forgot-password', { email: 'ninguem@teste.pt' })

    expect(blocked.status).toBe(429)
  })

  it('limita a 5 pedidos por 15 minutos a partir do mesmo IP', async () => {
    enableLimits()

    const allowed = await repeat(5, (index) =>
      post('/api/auth/forgot-password', { email: `pessoa${index}@teste.pt` }),
    )
    const blocked = await post('/api/auth/forgot-password', { email: 'outra@teste.pt' })

    expect(allowed.every((response) => response.status === 200)).toBe(true)
    expect(blocked.status).toBe(429)
  })

  it('limita a verificação e a gravação da senha nova', async () => {
    enableLimits()

    const attempts = await repeat(10, (index) =>
      post(index % 2 ? '/api/auth/reset-password' : '/api/auth/reset-password/check', {
        token: 'a'.repeat(64),
        password: 'nova-password',
      }),
    )
    const blocked = await post('/api/auth/reset-password/check', { token: 'a'.repeat(64) })

    expect(attempts.every((response) => response.status === 400)).toBe(true)
    expect(blocked.status).toBe(429)
  })
})
