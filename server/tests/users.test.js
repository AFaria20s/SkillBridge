import mongoose from 'mongoose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { registerUser } from './helpers.js'

function updateProfile(user, data) {
  return request(app).patch('/api/users/me').set('Authorization', `Bearer ${user.token}`).send(data)
}

describe('PATCH /api/users/me', () => {
  it('atualiza o perfil e nunca devolve a passwordHash', async () => {
    const ana = await registerUser('Ana')
    const response = await updateProfile(ana, {
      name: 'Ana Silva',
      course: 'Engenharia Informática',
      bio: 'Gosto de frontend',
      skills: [{ name: 'React', level: 3 }],
      availability: [
        { day: 'mon', period: 'morning' },
        { day: 'tue', period: 'afternoon' },
        { day: 'mon', period: 'morning' },
      ],
    })

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      id: ana.id,
      name: 'Ana Silva',
      course: 'Engenharia Informática',
      bio: 'Gosto de frontend',
      skills: [{ name: 'React', level: 3 }],
      availability: [
        { day: 'mon', period: 'morning' },
        { day: 'tue', period: 'afternoon' },
      ],
    })
    expect(response.body.user).not.toHaveProperty('passwordHash')

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ana.token}`)
    expect(me.body.user.name).toBe('Ana Silva')
    expect(me.body.user.availability).toHaveLength(2)
  })

  it('só altera os campos enviados', async () => {
    const ana = await registerUser('Ana')
    await updateProfile(ana, { bio: 'Bio inicial', skills: [{ name: 'Node', level: 2 }] })
    const response = await updateProfile(ana, { bio: 'Bio nova' })

    expect(response.body.user.bio).toBe('Bio nova')
    expect(response.body.user.skills).toEqual([{ name: 'Node', level: 2 }])
  })

  it.each([
    ['nível fora do intervalo', { skills: [{ name: 'React', level: 4 }] }],
    ['competências repetidas', { skills: [{ name: 'React', level: 2 }, { name: 'react', level: 3 }] }],
    ['dia inválido', { availability: [{ day: 'sat', period: 'morning' }] }],
    ['período inválido', { availability: [{ day: 'mon', period: 'night' }] }],
    ['corpo vazio', {}],
    ['campo não permitido', { email: 'outro@teste.pt' }],
  ])('recusa %s com 400', async (_label, data) => {
    const ana = await registerUser('Ana')
    const response = await updateProfile(ana, data)

    expect(response.status).toBe(400)
  })

  it('exige login', async () => {
    const response = await request(app).patch('/api/users/me').send({ bio: 'x' })

    expect(response.status).toBe(401)
  })
})

describe('GET /api/users/:id', () => {
  it('devolve o perfil público de outro utilizador', async () => {
    const ana = await registerUser('Ana')
    const bruno = await registerUser('Bruno')
    await updateProfile(bruno, { course: 'Design', availability: [{ day: 'fri', period: 'afternoon' }] })

    const response = await request(app).get(`/api/users/${bruno.id}`).set('Authorization', `Bearer ${ana.token}`)

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      id: bruno.id,
      name: 'Bruno',
      course: 'Design',
      availability: [{ day: 'fri', period: 'afternoon' }],
    })
    expect(response.body.user).not.toHaveProperty('email')
    expect(response.body.user).not.toHaveProperty('passwordHash')
  })

  it('devolve 400 para um id inválido e 404 para um que não existe', async () => {
    const ana = await registerUser('Ana')
    const missingId = new mongoose.Types.ObjectId().toString()

    const invalid = await request(app).get('/api/users/abc').set('Authorization', `Bearer ${ana.token}`)
    const missing = await request(app).get(`/api/users/${missingId}`).set('Authorization', `Bearer ${ana.token}`)

    expect(invalid.status).toBe(400)
    expect(missing.status).toBe(404)
  })

  it('lida com utilizadores guardados com o formato antigo de disponibilidade', async () => {
    const ana = await registerUser('Ana')
    await mongoose.connection
      .collection('users')
      .updateOne(
        { _id: new mongoose.Types.ObjectId(ana.id) },
        { $set: { availability: { days: [], timeSlots: [] } } },
      )

    const response = await request(app).get(`/api/users/${ana.id}`).set('Authorization', `Bearer ${ana.token}`)

    expect(response.status).toBe(200)
    expect(response.body.user.availability).toEqual([])
  })
})
