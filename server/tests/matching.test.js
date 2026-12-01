import mongoose from 'mongoose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { createProject, registerUser } from './helpers.js'

async function updateProfile(user, data) {
  return request(app).patch('/api/users/me').set('Authorization', `Bearer ${user.token}`).send(data)
}

describe('GET /api/matching/suggestions', () => {
  it('ordena projetos pela compatibilidade e devolve a pontuação de cada critério', async () => {
    const candidate = await registerUser('MatchingCandidate')
    const matchingOwner = await registerUser('MatchingOwner')
    const otherOwner = await registerUser('MatchingOtherOwner')
    await updateProfile(candidate, {
      skills: [{ name: 'React', level: 3 }],
      availability: [{ day: 'mon', period: 'morning' }],
    })
    await updateProfile(matchingOwner, {
      availability: [{ day: 'mon', period: 'morning' }],
    })
    await updateProfile(otherOwner, {
      availability: [{ day: 'fri', period: 'afternoon' }],
    })
    const matchingProject = await createProject(matchingOwner, {
      title: 'Projeto React',
      requiredSkills: [{ name: 'react', level: 3 }],
    })
    const nodeProject = await createProject(otherOwner, {
      title: 'Projeto Node',
      requiredSkills: [{ name: 'Node', level: 3 }],
    })
    expect(nodeProject).toMatchObject({ title: 'Projeto Node', status: 'open', maxMembers: 4 })
    expect(nodeProject.members).toHaveLength(1)

    const response = await request(app)
      .get('/api/matching/suggestions')
      .set('Authorization', `Bearer ${candidate.token}`)

    expect(response.status).toBe(200)
    expect(response.body.suggestions.map(({ project }) => project.title)).toEqual(['Projeto React', 'Projeto Node'])
    expect(response.body.suggestions[0].compatibility).toEqual({
      score: 100,
      criteria: [
        { key: 'skills', label: 'Competências', score: 100, available: true },
        { key: 'availability', label: 'Disponibilidade', score: 100, available: true },
        { key: 'desiredGrade', label: 'Nota pretendida', score: null, available: false },
      ],
    })
    expect(response.body.suggestions[0].project.id).toBe(matchingProject.id)
    expect(response.body.suggestions[1].compatibility.score).toBe(0)
  })

  it('omite projetos próprios, fechados e sem vagas', async () => {
    const candidate = await registerUser('Ana')
    const owner = await registerUser('Bruno')
    const member = await registerUser('Carla')
    const ownProject = await createProject(candidate, { title: 'Projeto próprio' })
    const fullProject = await createProject(owner, { title: 'Projeto cheio', maxMembers: 2 })
    const closedProject = await createProject(owner, { title: 'Projeto fechado' })

    const invitation = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ projectId: fullProject.id, userId: member.id })
    await request(app)
      .post(`/api/invitations/${invitation.body.invitation.id}/accept`)
      .set('Authorization', `Bearer ${member.token}`)

    await request(app)
      .patch(`/api/projects/${closedProject.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ status: 'closed' })
    await request(app)
      .post('/api/invitations/requests')
      .set('Authorization', `Bearer ${candidate.token}`)
      .send({ projectId: fullProject.id })

    const response = await request(app)
      .get('/api/matching/suggestions')
      .set('Authorization', `Bearer ${candidate.token}`)

    expect(response.status).toBe(200)
    expect(response.body.suggestions.map(({ project }) => project.id)).not.toContain(ownProject.id)
    expect(response.body.suggestions.map(({ project }) => project.id)).not.toContain(fullProject.id)
    expect(response.body.suggestions.map(({ project }) => project.id)).not.toContain(closedProject.id)
  })

  it('lida com disponibilidade legada guardada como objeto', async () => {
    const candidate = await registerUser('Ana')
    const owner = await registerUser('Bruno')
    await updateProfile(owner, { availability: [{ day: 'mon', period: 'morning' }] })
    await createProject(owner, { title: 'Projeto React' })
    await mongoose.connection.collection('users').updateOne(
      { _id: new mongoose.Types.ObjectId(candidate.id) },
      { $set: { availability: { days: ['mon'], timeSlots: ['morning'] } } },
    )

    const response = await request(app)
      .get('/api/matching/suggestions')
      .set('Authorization', `Bearer ${candidate.token}`)

    expect(response.status).toBe(200)
    expect(response.body.suggestions[0].compatibility.criteria[1]).toMatchObject({
      key: 'availability',
      score: 0,
      available: true,
    })
  })

  it('exige autenticação', async () => {
    const response = await request(app).get('/api/matching/suggestions')

    expect(response.status).toBe(401)
  })
})
