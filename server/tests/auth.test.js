import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'
import User from '../src/models/User.js'
import { registerUser } from './helpers.js'

const validUser = { name: 'Ana', email: 'ana@teste.pt', password: 'password123' }

describe('GET /api/health', () => {
  it('responde que o servidor está a funcionar', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })
})

describe('POST /api/auth/register', () => {
  it('cria a conta por confirmar e não inicia sessão', async () => {
    const response = await request(app).post('/api/auth/register').send(validUser)

    expect(response.status).toBe(201)
    expect(response.body.token).toBeUndefined()
    expect(response.body.user).toBeUndefined()
    expect(response.body.email).toBe('ana@teste.pt')

    const stored = await User.findOne({ email: 'ana@teste.pt' })
    expect(stored.emailVerified).toBe(false)
  })

  it('recusa dados inválidos com 400 e indica os campos', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'nao-e-email', password: '123' })

    expect(response.status).toBe(400)
    const fields = response.body.details.map((detail) => detail.field)
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']))
  })

  it('recusa um email já registado com 409', async () => {
    await request(app).post('/api/auth/register').send(validUser)
    const response = await request(app).post('/api/auth/register').send(validUser)

    expect(response.status).toBe(409)
  })
})

describe('POST /api/auth/login', () => {
  it('entra com as credenciais certas depois de confirmar o email', async () => {
    await request(app).post('/api/auth/register').send(validUser)
    await User.updateOne({ email: validUser.email }, { emailVerified: true })
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password })

    expect(response.status).toBe(200)
    expect(response.body.token).toBeTypeOf('string')
    expect(response.body.user.passwordHash).toBeUndefined()
    expect(response.body.user.emailVerified).toBe(true)
  })

  it('recusa uma password errada com 401', async () => {
    await request(app).post('/api/auth/register').send(validUser)
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'password-errada' })

    expect(response.status).toBe(401)
  })
})

describe('GET /api/auth/me', () => {
  it('devolve o utilizador do token', async () => {
    const ana = await registerUser('Ana')
    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ana.token}`)

    expect(response.status).toBe(200)
    expect(response.body.user.id).toBe(ana.id)
  })

  it('recusa pedidos sem token ou com token inválido', async () => {
    const withoutToken = await request(app).get('/api/auth/me')
    const withBadToken = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc')

    expect(withoutToken.status).toBe(401)
    expect(withBadToken.status).toBe(401)
  })
})
