import bcrypt from 'bcrypt'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../src/app.js'
import User from '../src/models/User.js'
import { sendEmailVerificationEmail, sendPasswordResetEmail } from '../src/services/mailer.js'

vi.mock('../src/services/mailer.js', () => ({
  sendPasswordResetEmail: vi.fn(),
  sendMail: vi.fn(),
  sendEmailVerificationEmail: vi.fn(),
}))

const ana = { name: 'Ana', email: 'ana@teste.pt', password: 'password123' }

function post(path, body) {
  return request(app).post(path).send(body)
}

function login(email = ana.email, password = ana.password) {
  return post('/api/auth/login', { email, password })
}

// token que seguiu no último email de confirmação
function lastVerificationToken() {
  const { verifyUrl } = sendEmailVerificationEmail.mock.calls.at(-1)[0]
  return new URL(verifyUrl).searchParams.get('token')
}

beforeEach(() => {
  sendEmailVerificationEmail.mockReset()
  sendPasswordResetEmail.mockReset()
})

describe('registo', () => {
  it('envia o email de confirmação com o link para o site', async () => {
    await post('/api/auth/register', ana)

    expect(sendEmailVerificationEmail).toHaveBeenCalledTimes(1)
    const { to, name, verifyUrl, expiresInHours } = sendEmailVerificationEmail.mock.calls[0][0]
    expect(to).toBe('ana@teste.pt')
    expect(name).toBe('Ana')
    expect(expiresInHours).toBe(24)
    expect(new URL(verifyUrl).pathname).toBe('/verificar-email')
    expect(lastVerificationToken()).toMatch(/^[a-f0-9]{64}$/)
  })

  it('cria a conta mesmo que o envio do email falhe', async () => {
    sendEmailVerificationEmail.mockRejectedValueOnce(new Error('Brevo em baixo'))
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})

    const response = await post('/api/auth/register', ana)

    expect(response.status).toBe(201)
    expect(await User.exists({ email: ana.email })).toBeTruthy()
  })

  it('guarda só o hash do token', async () => {
    await post('/api/auth/register', ana)
    const stored = await User.findOne({ email: ana.email }).select('+emailVerificationTokenHash')

    expect(stored.emailVerificationTokenHash).toBeTypeOf('string')
    expect(stored.emailVerificationTokenHash).not.toBe(lastVerificationToken())
  })
})

describe('login antes de confirmar', () => {
  it('recusa com 403 e um código que o site reconhece', async () => {
    await post('/api/auth/register', ana)
    const response = await login()

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'Email not verified', code: 'EMAIL_NOT_VERIFIED' })
    expect(response.body.token).toBeUndefined()
  })

  it('com a senha errada responde 401, sem revelar que a conta está por confirmar', async () => {
    await post('/api/auth/register', ana)

    expect((await login(ana.email, 'password-errada')).status).toBe(401)
  })

  it('contas antigas, sem o campo, continuam a entrar', async () => {
    await User.collection.insertOne({
      name: 'Antiga',
      email: 'antiga@teste.pt',
      passwordHash: await bcrypt.hash('password123', 4),
      skills: [],
      availability: [],
    })

    const response = await login('antiga@teste.pt', 'password123')

    expect(response.status).toBe(200)
    expect(response.body.user.emailVerified).toBe(true)
  })
})

describe('POST /api/auth/verify-email', () => {
  it('ativa a conta e a pessoa já consegue entrar', async () => {
    await post('/api/auth/register', ana)

    const response = await post('/api/auth/verify-email', { token: lastVerificationToken() })

    expect(response.status).toBe(200)
    expect((await login()).status).toBe(200)
  })

  it('só deixa usar o link uma vez', async () => {
    await post('/api/auth/register', ana)
    const token = lastVerificationToken()

    await post('/api/auth/verify-email', { token })

    expect((await post('/api/auth/verify-email', { token })).status).toBe(400)
  })

  it('recusa um link expirado ou desconhecido', async () => {
    await post('/api/auth/register', ana)
    const token = lastVerificationToken()
    await User.updateOne({ email: ana.email }, { emailVerificationExpiresAt: new Date(Date.now() - 1000) })

    expect((await post('/api/auth/verify-email', { token })).status).toBe(400)
    expect((await post('/api/auth/verify-email', { token: 'a'.repeat(64) })).status).toBe(400)
    expect((await post('/api/auth/verify-email', {})).status).toBe(400)
    expect((await login()).status).toBe(403)
  })
})

describe('POST /api/auth/resend-verification', () => {
  it('envia um link novo e o anterior deixa de servir', async () => {
    await post('/api/auth/register', ana)
    const oldToken = lastVerificationToken()

    const response = await post('/api/auth/resend-verification', { email: 'ANA@teste.pt' })
    const newToken = lastVerificationToken()

    expect(response.status).toBe(200)
    expect(sendEmailVerificationEmail).toHaveBeenCalledTimes(2)
    expect(newToken).not.toBe(oldToken)
    expect((await post('/api/auth/verify-email', { token: oldToken })).status).toBe(400)
    expect((await post('/api/auth/verify-email', { token: newToken })).status).toBe(200)
  })

  it('responde igual para contas já confirmadas ou inexistentes, sem enviar nada', async () => {
    await post('/api/auth/register', ana)
    const unconfirmed = await post('/api/auth/resend-verification', { email: ana.email })
    await post('/api/auth/verify-email', { token: lastVerificationToken() })
    sendEmailVerificationEmail.mockReset()

    const confirmed = await post('/api/auth/resend-verification', { email: ana.email })
    const unknown = await post('/api/auth/resend-verification', { email: 'ninguem@teste.pt' })

    expect(confirmed.body).toEqual(unconfirmed.body)
    expect(unknown.body).toEqual(unconfirmed.body)
    expect(sendEmailVerificationEmail).not.toHaveBeenCalled()
  })
})

describe('redefinir a senha', () => {
  it('também confirma o email, porque o link foi para a caixa de correio', async () => {
    await post('/api/auth/register', ana)
    await post('/api/auth/forgot-password', { email: ana.email })
    const { resetUrl } = sendPasswordResetEmail.mock.calls.at(-1)[0]
    const token = new URL(resetUrl).searchParams.get('token')

    await post('/api/auth/reset-password', { token, password: 'nova-password' })

    expect((await login(ana.email, 'nova-password')).status).toBe(200)
  })
})
