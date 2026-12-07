import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../src/app.js'
import User from '../src/models/User.js'
import { sendPasswordResetEmail } from '../src/services/mailer.js'
import { registerUser } from './helpers.js'

vi.mock('../src/services/mailer.js', () => ({
  sendPasswordResetEmail: vi.fn(),
  sendMail: vi.fn(),
  sendEmailVerificationEmail: vi.fn(),
}))

// pede um link de recuperação e devolve o token que seguiria no email
async function requestResetToken(email) {
  await request(app).post('/api/auth/forgot-password').send({ email })
  const { resetUrl } = sendPasswordResetEmail.mock.calls.at(-1)[0]
  return new URL(resetUrl).searchParams.get('token')
}

function login(email, password) {
  return request(app).post('/api/auth/login').send({ email, password })
}

beforeEach(() => {
  sendPasswordResetEmail.mockReset()
})

describe('POST /api/auth/forgot-password', () => {
  it('envia um link de recuperação para um email registado', async () => {
    await registerUser('Ana')
    const response = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'ANA@teste.pt' })

    expect(response.status).toBe(200)
    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(1)

    const { to, resetUrl } = sendPasswordResetEmail.mock.calls[0][0]
    expect(to).toBe('ana@teste.pt')
    expect(new URL(resetUrl).pathname).toBe('/redefinir-palavra-passe')
    expect(new URL(resetUrl).searchParams.get('token')).toMatch(/^[a-f0-9]{64}$/)
  })

  it('responde igual para um email que não existe, sem enviar nada', async () => {
    await registerUser('Ana')
    const known = await request(app).post('/api/auth/forgot-password').send({ email: 'ana@teste.pt' })
    const unknown = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'ninguem@teste.pt' })

    expect(unknown.status).toBe(200)
    expect(unknown.body).toEqual(known.body)
    expect(sendPasswordResetEmail).toHaveBeenCalledTimes(1)
  })

  it('não revela o email se o envio falhar', async () => {
    await registerUser('Ana')
    sendPasswordResetEmail.mockRejectedValueOnce(new Error('SMTP em baixo'))
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})

    const response = await request(app).post('/api/auth/forgot-password').send({ email: 'ana@teste.pt' })

    expect(response.status).toBe(200)
  })

  it('guarda só o hash do token e nunca o devolve', async () => {
    const ana = await registerUser('Ana')
    const token = await requestResetToken('ana@teste.pt')
    const stored = await User.findById(ana.id).select('+passwordResetTokenHash +passwordResetExpiresAt')

    expect(stored.passwordResetTokenHash).toBeTypeOf('string')
    expect(stored.passwordResetTokenHash).not.toBe(token)
    expect(stored.passwordResetExpiresAt.getTime()).toBeGreaterThan(Date.now())

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ana.token}`)
    expect(me.body.user.passwordResetTokenHash).toBeUndefined()
    expect(me.body.user.passwordResetExpiresAt).toBeUndefined()
  })

  it('recusa um email inválido com 400', async () => {
    const response = await request(app).post('/api/auth/forgot-password').send({ email: 'nao-e-email' })

    expect(response.status).toBe(400)
    expect(response.body.details.map((detail) => detail.field)).toContain('email')
  })
})

describe('POST /api/auth/reset-password', () => {
  it('muda a palavra-passe com um token válido', async () => {
    await registerUser('Ana')
    const token = await requestResetToken('ana@teste.pt')

    const response = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'nova-password' })

    expect(response.status).toBe(200)
    expect((await login('ana@teste.pt', 'nova-password')).status).toBe(200)
    expect((await login('ana@teste.pt', 'password123')).status).toBe(401)
  })

  it('só deixa usar o token uma vez', async () => {
    await registerUser('Ana')
    const token = await requestResetToken('ana@teste.pt')

    await request(app).post('/api/auth/reset-password').send({ token, password: 'nova-password' })
    const second = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'outra-password' })

    expect(second.status).toBe(400)
  })

  it('invalida o link anterior quando se pede um novo', async () => {
    await registerUser('Ana')
    const oldToken = await requestResetToken('ana@teste.pt')
    await requestResetToken('ana@teste.pt')

    const response = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: oldToken, password: 'nova-password' })

    expect(response.status).toBe(400)
  })

  it('recusa um token expirado', async () => {
    const ana = await registerUser('Ana')
    const token = await requestResetToken('ana@teste.pt')
    await User.findByIdAndUpdate(ana.id, { passwordResetExpiresAt: new Date(Date.now() - 1000) })

    const response = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'nova-password' })

    expect(response.status).toBe(400)
  })

  it('recusa um token desconhecido e uma palavra-passe curta', async () => {
    await registerUser('Ana')
    const token = await requestResetToken('ana@teste.pt')

    const unknown = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'a'.repeat(64), password: 'nova-password' })
    const shortPassword = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: '123' })

    expect(unknown.status).toBe(400)
    expect(shortPassword.status).toBe(400)
    expect(shortPassword.body.details.map((detail) => detail.field)).toContain('password')
  })
})

describe('POST /api/auth/reset-password/check', () => {
  function check(token) {
    return request(app).post('/api/auth/reset-password/check').send({ token })
  }

  it('confirma um token válido sem o gastar', async () => {
    await registerUser('Ana')
    const token = await requestResetToken('ana@teste.pt')

    const response = await check(token)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ valid: true })

    const reset = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'nova-password' })
    expect(reset.status).toBe(200)
  })

  it('recusa um token já usado, expirado ou desconhecido', async () => {
    await registerUser('Ana')
    const usedToken = await requestResetToken('ana@teste.pt')
    await request(app).post('/api/auth/reset-password').send({ token: usedToken, password: 'nova-password' })

    const bruno = await registerUser('Bruno')
    const expiredToken = await requestResetToken('bruno@teste.pt')
    await User.findByIdAndUpdate(bruno.id, { passwordResetExpiresAt: new Date(Date.now() - 1000) })

    expect((await check(usedToken)).status).toBe(400)
    expect((await check(expiredToken)).status).toBe(400)
    expect((await check('a'.repeat(64))).status).toBe(400)
  })

  it('recusa um pedido sem token', async () => {
    const response = await request(app).post('/api/auth/reset-password/check').send({})

    expect(response.status).toBe(400)
    expect(response.body.details.map((detail) => detail.field)).toContain('token')
  })
})

describe('Lembrar neste dispositivo', () => {
  function sessionDays(token) {
    const { iat, exp } = jwt.decode(token)
    return (exp - iat) / (24 * 60 * 60)
  }

  it('dá uma sessão curta por omissão e longa com rememberMe', async () => {
    await registerUser('Ana')

    const normal = await login('ana@teste.pt', 'password123')
    const remembered = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ana@teste.pt', password: 'password123', rememberMe: true })

    expect(sessionDays(normal.body.token)).toBe(1)
    expect(sessionDays(remembered.body.token)).toBe(30)
  })

  it('respeita as durações configuradas', async () => {
    vi.stubEnv('JWT_EXPIRES_IN', '2h')
    vi.stubEnv('JWT_REMEMBER_EXPIRES_IN', '7d')
    await registerUser('Ana')

    const normal = await login('ana@teste.pt', 'password123')
    const remembered = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ana@teste.pt', password: 'password123', rememberMe: true })
    vi.unstubAllEnvs()

    expect(sessionDays(normal.body.token)).toBeCloseTo(2 / 24)
    expect(sessionDays(remembered.body.token)).toBe(7)
  })

  it('recusa rememberMe que não seja booleano', async () => {
    await registerUser('Ana')
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ana@teste.pt', password: 'password123', rememberMe: 'sim' })

    expect(response.status).toBe(400)
  })
})
