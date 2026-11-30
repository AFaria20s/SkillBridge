import mongoose from 'mongoose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { createProject, registerUser } from './helpers.js'

// notificações do utilizador, das mais recentes para as mais antigas
async function getNotifications(user) {
  const response = await request(app).get('/api/notifications').set('Authorization', `Bearer ${user.token}`)
  return response.body.notifications
}

describe('notificações dos convites', () => {
  it('o convidado é avisado do convite e o dono é avisado quando é aceite', async () => {
    const ana = await registerUser('Ana')
    const carla = await registerUser('Carla')
    const project = await createProject(ana, { title: 'Projeto X' })

    const invite = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ana.token}`)
      .send({ projectId: project.id, userId: carla.id })

    const carlaNotifications = await getNotifications(carla)
    expect(carlaNotifications).toHaveLength(1)
    expect(carlaNotifications[0].type).toBe('invitation_received')
    expect(carlaNotifications[0].actor.name).toBe('Ana')
    expect(carlaNotifications[0].project.title).toBe('Projeto X')

    await request(app)
      .post(`/api/invitations/${invite.body.invitation.id}/accept`)
      .set('Authorization', `Bearer ${carla.token}`)

    const anaNotifications = await getNotifications(ana)
    expect(anaNotifications.map((notification) => notification.type)).toEqual(['invitation_accepted'])
  })

  it('o dono é avisado quando alguém pede para entrar', async () => {
    const ana = await registerUser('Ana')
    const carla = await registerUser('Carla')
    const project = await createProject(ana, { joinPolicy: 'members' })

    await request(app)
      .post('/api/invitations/requests')
      .set('Authorization', `Bearer ${carla.token}`)
      .send({ projectId: project.id })

    const anaNotifications = await getNotifications(ana)
    expect(anaNotifications.map((notification) => notification.type)).toEqual(['approval_needed'])
  })
})

describe('contador e marcar como lida', () => {
  it('a notificação lida deixa de contar e não se pode marcar a de outro utilizador', async () => {
    const ana = await registerUser('Ana')
    const carla = await registerUser('Carla')
    const project = await createProject(ana)
    await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${ana.token}`)
      .send({ projectId: project.id, userId: carla.id })

    const [notification] = await getNotifications(carla)

    const countBefore = await request(app).get('/api/notifications/unread-count').set('Authorization', `Bearer ${carla.token}`)
    expect(countBefore.body.count).toBe(1)

    const otherUser = await request(app)
      .patch(`/api/notifications/${notification.id}/read`)
      .set('Authorization', `Bearer ${ana.token}`)
    expect(otherUser.status).toBe(404)

    const markAsRead = await request(app)
      .patch(`/api/notifications/${notification.id}/read`)
      .set('Authorization', `Bearer ${carla.token}`)
    expect(markAsRead.body.notification.read).toBe(true)

    const countAfter = await request(app).get('/api/notifications/unread-count').set('Authorization', `Bearer ${carla.token}`)
    expect(countAfter.body.count).toBe(0)
  })

  it('devolve 400 para id inválido, 404 se não existir e 401 sem login', async () => {
    const ana = await registerUser('Ana')
    const missingId = new mongoose.Types.ObjectId().toString()

    const invalidId = await request(app).patch('/api/notifications/abc/read').set('Authorization', `Bearer ${ana.token}`)
    const missing = await request(app).patch(`/api/notifications/${missingId}/read`).set('Authorization', `Bearer ${ana.token}`)
    const withoutLogin = await request(app).get('/api/notifications')

    expect(invalidId.status).toBe(400)
    expect(missing.status).toBe(404)
    expect(withoutLogin.status).toBe(401)
  })
})
