import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { createProject, registerUser } from './helpers.js'

let owner = null
let member = null
let guest = null

// envia um pedido autenticado como o utilizador indicado
function asUser(user) {
  return {
    get: (url) => request(app).get(url).set('Authorization', `Bearer ${user.token}`),
    post: (url, body) => request(app).post(url).set('Authorization', `Bearer ${user.token}`).send(body),
  }
}

// projeto com dono e um membro já aceite
async function createProjectWithMember(data) {
  const project = await createProject(owner, data)
  const invite = await asUser(owner).post('/api/invitations', { projectId: project.id, userId: member.id })
  await asUser(member).post(`/api/invitations/${invite.body.invitation.id}/accept`)
  return project
}

beforeEach(async () => {
  owner = await registerUser('Ana')
  member = await registerUser('Bruno')
  guest = await registerUser('Carla')
})

describe('convites do dono', () => {
  it('o convite do dono vai direto para o convidado, que aceita e passa a membro', async () => {
    const project = await createProject(owner)

    const invite = await asUser(owner).post('/api/invitations', { projectId: project.id, userId: guest.id })
    expect(invite.status).toBe(201)
    expect(invite.body.invitation.status).toBe('pending_user')

    const received = await asUser(guest).get('/api/invitations')
    expect(received.body.received.map((invitation) => invitation.id)).toEqual([invite.body.invitation.id])

    const accept = await asUser(guest).post(`/api/invitations/${invite.body.invitation.id}/accept`)
    expect(accept.body.invitation.status).toBe('accepted')

    const updatedProject = await asUser(owner).get(`/api/projects/${project.id}`)
    expect(updatedProject.body.project.members.map((user) => user.id)).toContain(guest.id)
  })

  it('não deixa convidar quem já é membro nem repetir um convite pendente', async () => {
    const project = await createProject(owner)
    await asUser(owner).post('/api/invitations', { projectId: project.id, userId: guest.id })

    const repeated = await asUser(owner).post('/api/invitations', { projectId: project.id, userId: guest.id })
    const alreadyMember = await asUser(owner).post('/api/invitations', { projectId: project.id, userId: owner.id })

    expect(repeated.status).toBe(409)
    expect(alreadyMember.status).toBe(409)
  })

  it('só o convidado pode aceitar ou recusar', async () => {
    const project = await createProject(owner)
    const invite = await asUser(owner).post('/api/invitations', { projectId: project.id, userId: guest.id })

    const accept = await asUser(member).post(`/api/invitations/${invite.body.invitation.id}/accept`)
    const decline = await asUser(member).post(`/api/invitations/${invite.body.invitation.id}/decline`)

    expect(accept.status).toBe(403)
    expect(decline.status).toBe(403)
  })

  it('não deixa entrar num projeto cheio', async () => {
    const project = await createProjectWithMember({ maxMembers: 2 })

    const invite = await asUser(owner).post('/api/invitations', { projectId: project.id, userId: guest.id })

    expect(invite.status).toBe(409)
    expect(invite.body.error).toBe('Project is full')
  })

  it('não deixa convidar nem pedir para entrar num projeto fechado', async () => {
    const project = await createProject(owner, { joinPolicy: 'members' })
    await request(app)
      .patch(`/api/projects/${project.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ status: 'closed' })

    const invite = await asUser(owner).post('/api/invitations', { projectId: project.id, userId: guest.id })
    const joinRequest = await asUser(guest).post('/api/invitations/requests', { projectId: project.id })

    expect(invite.status).toBe(409)
    expect(invite.body.error).toBe('Project is closed')
    expect(joinRequest.status).toBe(409)
  })
})

describe('projetos owner_only', () => {
  it('os membros não podem convidar e ninguém pode pedir para entrar', async () => {
    const project = await createProjectWithMember({ joinPolicy: 'owner_only' })

    const memberInvite = await asUser(member).post('/api/invitations', { projectId: project.id, userId: guest.id })
    const joinRequest = await asUser(guest).post('/api/invitations/requests', { projectId: project.id })

    expect(memberInvite.status).toBe(403)
    expect(joinRequest.status).toBe(403)
  })
})

describe('projetos members', () => {
  it('o convite de um membro espera pela aprovação do dono antes de chegar ao convidado', async () => {
    const project = await createProjectWithMember({ joinPolicy: 'members' })

    const invite = await asUser(member).post('/api/invitations', { projectId: project.id, userId: guest.id })
    expect(invite.body.invitation.status).toBe('pending_owner')

    const beforeApproval = await asUser(guest).get('/api/invitations')
    expect(beforeApproval.body.received).toEqual([])

    const ownerView = await asUser(owner).get('/api/invitations')
    expect(ownerView.body.pendingApproval.map((invitation) => invitation.id)).toEqual([invite.body.invitation.id])

    const notOwnerApproval = await asUser(member).post(`/api/invitations/${invite.body.invitation.id}/accept`)
    expect(notOwnerApproval.status).toBe(403)

    const approval = await asUser(owner).post(`/api/invitations/${invite.body.invitation.id}/accept`)
    expect(approval.body.invitation.status).toBe('pending_user')

    const accept = await asUser(guest).post(`/api/invitations/${invite.body.invitation.id}/accept`)
    expect(accept.body.invitation.status).toBe('accepted')
  })

  it('o pedido para entrar é aprovado pelo dono e o utilizador passa a membro', async () => {
    const project = await createProject(owner, { joinPolicy: 'members' })

    const joinRequest = await asUser(guest).post('/api/invitations/requests', { projectId: project.id })
    expect(joinRequest.status).toBe(201)

    const approval = await asUser(owner).post(`/api/invitations/${joinRequest.body.invitation.id}/accept`)
    expect(approval.body.invitation.status).toBe('accepted')

    const updatedProject = await asUser(owner).get(`/api/projects/${project.id}`)
    expect(updatedProject.body.project.members.map((user) => user.id)).toContain(guest.id)
  })

  it('o dono recusa o pedido e já não pode ser aceite depois', async () => {
    const project = await createProject(owner, { joinPolicy: 'members' })
    const joinRequest = await asUser(guest).post('/api/invitations/requests', { projectId: project.id })

    const decline = await asUser(owner).post(`/api/invitations/${joinRequest.body.invitation.id}/decline`)
    const lateAccept = await asUser(owner).post(`/api/invitations/${joinRequest.body.invitation.id}/accept`)

    expect(decline.body.invitation.status).toBe('declined')
    expect(lateAccept.status).toBe(409)
  })
})

describe('validações', () => {
  it('devolve 400 para ids inválidos e 401 sem login', async () => {
    const badBody = await asUser(owner).post('/api/invitations', { projectId: 'abc', userId: guest.id })
    const badParam = await asUser(owner).post('/api/invitations/abc/accept')
    const withoutLogin = await request(app).get('/api/invitations')

    expect(badBody.status).toBe(400)
    expect(badParam.status).toBe(400)
    expect(withoutLogin.status).toBe(401)
  })
})
