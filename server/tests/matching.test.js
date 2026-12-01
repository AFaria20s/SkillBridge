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

  it('omite projetos com convite ou pedido pendente para o utilizador', async () => {
    const candidate = await registerUser('PendingCandidate')
    const invitationOwner = await registerUser('PendingInvitationOwner')
    const requestOwner = await registerUser('PendingRequestOwner')
    const invitedProject = await createProject(invitationOwner, { title: 'Projeto com convite pendente' })
    const requestedProject = await createProject(requestOwner, {
      title: 'Projeto com pedido pendente',
      joinPolicy: 'members',
    })

    const invitation = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${invitationOwner.token}`)
      .send({ projectId: invitedProject.id, userId: candidate.id })
    const joinRequest = await request(app)
      .post('/api/invitations/requests')
      .set('Authorization', `Bearer ${candidate.token}`)
      .send({ projectId: requestedProject.id })

    expect(invitation.status).toBe(201)
    expect(joinRequest.status).toBe(201)

    const response = await request(app)
      .get('/api/matching/suggestions')
      .set('Authorization', `Bearer ${candidate.token}`)

    expect(response.status).toBe(200)
    expect(response.body.suggestions).toEqual([])
  })

  it('devolve indisponibilidade como não aplicável para disponibilidade vazia ou legada', async () => {
    const candidate = await registerUser('LegacyAvailabilityCandidate')
    const noAvailability = await registerUser('NoAvailabilityCandidate')
    const owner = await registerUser('Bruno')
    await updateProfile(candidate, { skills: [{ name: 'React', level: 3 }] })
    await updateProfile(owner, { availability: [{ day: 'mon', period: 'morning' }] })
    await createProject(owner, {
      title: 'Projeto React',
      requiredSkills: [{ name: 'React', level: 3 }],
    })
    await mongoose.connection.collection('users').updateOne(
      { _id: new mongoose.Types.ObjectId(candidate.id) },
      { $set: { availability: { days: ['mon'], timeSlots: ['morning'] } } },
    )

    const response = await request(app)
      .get('/api/matching/suggestions')
      .set('Authorization', `Bearer ${candidate.token}`)
    const noAvailabilityResponse = await request(app)
      .get('/api/matching/suggestions')
      .set('Authorization', `Bearer ${noAvailability.token}`)

    expect(response.status).toBe(200)
    expect(response.body.suggestions[0].compatibility.score).toBe(100)
    expect(response.body.suggestions[0].compatibility.criteria[0]).toMatchObject({
      key: 'skills',
      score: 100,
      available: true,
    })
    expect(response.body.suggestions[0].compatibility.criteria[1]).toMatchObject({
      key: 'availability',
      score: null,
      available: false,
    })
    expect(noAvailabilityResponse.status).toBe(200)
    expect(noAvailabilityResponse.body.suggestions[0].compatibility.criteria[1]).toMatchObject({
      key: 'availability',
      score: null,
      available: false,
    })
  })

  it('paginates as sugestões ordenadas e limita o tamanho da página', async () => {
    const candidate = await registerUser('PaginationCandidate')
    const owner = await registerUser('PaginationOwner')
    const projects = await Promise.all(
      ['Projeto A', 'Projeto B', 'Projeto C'].map((title) => createProject(owner, { title })),
    )

    const firstPage = await request(app)
      .get('/api/matching/suggestions?page=1&limit=2')
      .set('Authorization', `Bearer ${candidate.token}`)
    const secondPage = await request(app)
      .get('/api/matching/suggestions?page=2&limit=2')
      .set('Authorization', `Bearer ${candidate.token}`)

    expect(firstPage.status).toBe(200)
    expect(firstPage.body.suggestions).toHaveLength(2)
    expect(firstPage.body.pagination).toEqual({ page: 1, limit: 2, total: 3, pages: 2 })
    expect(secondPage.status).toBe(200)
    expect(secondPage.body.suggestions).toHaveLength(1)
    expect(secondPage.body.pagination).toEqual({ page: 2, limit: 2, total: 3, pages: 2 })
    expect(
      [...firstPage.body.suggestions, ...secondPage.body.suggestions].map(({ project }) => project.id).sort(),
    ).toEqual(projects.map(({ id }) => id).sort())
  })

  it('exige autenticação', async () => {
    const response = await request(app).get('/api/matching/suggestions')

    expect(response.status).toBe(401)
  })
})
