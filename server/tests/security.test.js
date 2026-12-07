import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../src/app.js'
import { authenticateToken } from '../src/middleware/auth.js'
import User from '../src/models/User.js'
import { sendPasswordResetEmail } from '../src/services/mailer.js'
import { registerUser } from './helpers.js'

vi.mock('../src/services/mailer.js', () => ({
  sendPasswordResetEmail: vi.fn(),
  sendMail: vi.fn(),
  sendEmailVerificationEmail: vi.fn(),
}))

// token assinado como se tivesse sido emitido há uns segundos
function oldToken(userId, secondsAgo = 60) {
  const iat = Math.floor(Date.now() / 1000) - secondsAgo
  return jwt.sign({ iat }, process.env.JWT_SECRET, { subject: userId, expiresIn: '1d' })
}

function getMe(token) {
  return request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)
}

describe('helmet', () => {
  it('envia os cabeçalhos de segurança', async () => {
    const response = await request(app).get('/api/health')

    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN')
    expect(response.headers['x-powered-by']).toBeUndefined()

    const csp = response.headers['content-security-policy']
    expect(csp).toContain("default-src 'self'")
    expect(csp).not.toContain('upgrade-insecure-requests')
  })
})

describe('utilizador do token', () => {
  it('recusa o token de um utilizador que foi apagado', async () => {
    const ana = await registerUser('Ana')
    expect((await getMe(ana.token)).status).toBe(200)

    await User.findByIdAndDelete(ana.id)

    expect((await getMe(ana.token)).status).toBe(401)
    expect(await authenticateToken(ana.token)).toBeNull()
  })

  it('recusa um token com um id que não é válido', async () => {
    const token = jwt.sign({}, process.env.JWT_SECRET, { subject: 'nao-e-um-id' })

    expect((await getMe(token)).status).toBe(401)
  })

  it('recusa nas rotas protegidas e não só no /me', async () => {
    const ana = await registerUser('Ana')
    await User.findByIdAndDelete(ana.id)

    const response = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${ana.token}`)

    expect(response.status).toBe(401)
  })
})

describe('sessões depois de redefinir a senha', () => {
  async function resetPasswordOf(email, password) {
    await request(app).post('/api/auth/forgot-password').send({ email })
    const { resetUrl } = sendPasswordResetEmail.mock.calls.at(-1)[0]
    const token = new URL(resetUrl).searchParams.get('token')

    return request(app).post('/api/auth/reset-password').send({ token, password })
  }

  beforeEach(() => {
    sendPasswordResetEmail.mockReset()
  })

  it('termina as sessões abertas antes da mudança', async () => {
    const ana = await registerUser('Ana')
    const sessionBefore = oldToken(ana.id)
    expect((await getMe(sessionBefore)).status).toBe(200)

    expect((await resetPasswordOf('ana@teste.pt', 'nova-password')).status).toBe(200)

    expect((await getMe(sessionBefore)).status).toBe(401)
    const stored = await User.findById(ana.id).select('+passwordChangedAt')
    expect(stored.passwordChangedAt).toBeInstanceOf(Date)
  })

  it('aceita a sessão nova feita com a senha nova', async () => {
    await registerUser('Ana')
    await resetPasswordOf('ana@teste.pt', 'nova-password')

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ana@teste.pt', password: 'nova-password' })

    expect(login.status).toBe(200)
    expect((await getMe(login.body.token)).status).toBe(200)
  })

  it('não devolve a data da mudança na API', async () => {
    const ana = await registerUser('Ana')
    await User.findByIdAndUpdate(ana.id, { passwordChangedAt: new Date(Date.now() - 60_000) })

    const response = await getMe(ana.token)

    expect(response.body.user.passwordChangedAt).toBeUndefined()
  })
})
