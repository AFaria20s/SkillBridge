import mongoose from 'mongoose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { createProject, registerUser } from './helpers.js'

describe('POST /api/projects', () => {
  it('cria o projeto com o autor como dono e primeiro membro', async () => {
    const ana = await registerUser('Ana')
    const response = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ana.token}`)
      .send({ title: 'App de horários', description: 'Uma app', requiredSkills: [{ name: 'React', level: 3 }] })

    expect(response.status).toBe(201)
    expect(response.body.project.owner.id).toBe(ana.id)
    expect(response.body.project.members.map((member) => member.id)).toEqual([ana.id])
  })

  it('recusa dados inválidos com 400', async () => {
    const ana = await registerUser('Ana')
    const response = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ana.token}`)
      .send({ title: 'AB', description: '' })

    expect(response.status).toBe(400)
  })

  it('recusa competências com nível acima de 3', async () => {
    const ana = await registerUser('Ana')
    const response = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ana.token}`)
      .send({ title: 'Projeto', description: 'Uma app', requiredSkills: [{ name: 'React', level: 4 }] })

    expect(response.status).toBe(400)
  })

  it('exige login', async () => {
    const response = await request(app).post('/api/projects').send({ title: 'Projeto', description: 'x' })

    expect(response.status).toBe(401)
  })
})

describe('GET /api/projects', () => {
  it('filtra por competência e por pesquisa no título', async () => {
    const ana = await registerUser('Ana')
    await createProject(ana, { title: 'Loja online', requiredSkills: [{ name: 'Node', level: 2 }] })
    await createProject(ana, { title: 'Jogo de cartas', requiredSkills: [{ name: 'React', level: 2 }] })

    const bySkill = await request(app).get('/api/projects?skill=react').set('Authorization', `Bearer ${ana.token}`)
    const bySearch = await request(app).get('/api/projects?search=loja').set('Authorization', `Bearer ${ana.token}`)

    expect(bySkill.body.projects.map((project) => project.title)).toEqual(['Jogo de cartas'])
    expect(bySearch.body.projects.map((project) => project.title)).toEqual(['Loja online'])
  })

  it('inclui a compatibilidade calculada para o perfil de quem consulta', async () => {
    const candidate = await registerUser('Candidate')
    const owner = await registerUser('Owner')
    await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${candidate.token}`)
      .send({
        skills: [{ name: 'React', level: 3 }],
        availability: [{ day: 'mon', period: 'morning' }],
      })
    await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ availability: [{ day: 'mon', period: 'morning' }] })
    await createProject(owner, {
      title: 'Projeto React',
      requiredSkills: [{ name: 'React', level: 3 }],
    })

    const response = await request(app).get('/api/projects').set('Authorization', `Bearer ${candidate.token}`)

    expect(response.status).toBe(200)
    expect(response.body.projects[0].compatibility.score).toBe(100)
    expect(response.body.projects[0].compatibility.criteria).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'skills', score: 100 }),
        expect.objectContaining({ key: 'availability', score: 100 }),
      ]),
    )
  })
})

describe('GET /api/projects/:id', () => {
  it('devolve 404 para um projeto que não existe', async () => {
    const ana = await registerUser('Ana')
    const missingId = new mongoose.Types.ObjectId().toString()
    const response = await request(app).get(`/api/projects/${missingId}`).set('Authorization', `Bearer ${ana.token}`)

    expect(response.status).toBe(404)
  })
})

describe('PATCH e DELETE /api/projects/:id', () => {
  it('só o dono pode alterar ou apagar o projeto', async () => {
    const ana = await registerUser('Ana')
    const bruno = await registerUser('Bruno')
    const project = await createProject(ana)

    const update = await request(app)
      .patch(`/api/projects/${project.id}`)
      .set('Authorization', `Bearer ${bruno.token}`)
      .send({ status: 'closed' })
    const removal = await request(app).delete(`/api/projects/${project.id}`).set('Authorization', `Bearer ${bruno.token}`)

    expect(update.status).toBe(403)
    expect(removal.status).toBe(403)
  })

  it('o dono fecha o projeto e depois apaga-o', async () => {
    const ana = await registerUser('Ana')
    const project = await createProject(ana)

    const update = await request(app)
      .patch(`/api/projects/${project.id}`)
      .set('Authorization', `Bearer ${ana.token}`)
      .send({ status: 'closed' })
    const removal = await request(app).delete(`/api/projects/${project.id}`).set('Authorization', `Bearer ${ana.token}`)
    const afterRemoval = await request(app).get(`/api/projects/${project.id}`).set('Authorization', `Bearer ${ana.token}`)

    expect(update.body.project.status).toBe('closed')
    expect(removal.status).toBe(204)
    expect(afterRemoval.status).toBe(404)
  })
})

describe('GET /api/users', () => {
  it('lista utilizadores sem dados privados', async () => {
    const ana = await registerUser('Ana')
    await registerUser('Bruno')
    const response = await request(app).get('/api/users?search=bru').set('Authorization', `Bearer ${ana.token}`)

    expect(response.status).toBe(200)
    expect(response.body.users.map((user) => user.name)).toEqual(['Bruno'])
    expect(response.body.users[0].email).toBeUndefined()
    expect(response.body.users[0].passwordHash).toBeUndefined()
  })
})
