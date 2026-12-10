import mongoose from 'mongoose'
import { z } from 'zod'
import Invitation from '../models/Invitation.js'
import Notification from '../models/Notification.js'
import Project from '../models/Project.js'
import User from '../models/User.js'
import { sendSystemMessage } from '../sockets/chat.js'

const USER_PUBLIC_FIELDS = 'name course'
const PENDING_STATUSES = ['pending_owner', 'pending_user']

const objectIdSchema = z.string().refine((value) => mongoose.isValidObjectId(value), 'Invalid id')

const createInviteSchema = z.object({
  projectId: objectIdSchema,
  userId: objectIdSchema,
})

const createRequestSchema = z.object({
  projectId: objectIdSchema,
})

const invitationParamsSchema = z.object({
  id: objectIdSchema,
})

function validationError(response, error) {
  return response.status(400).json({
    error: 'Invalid request data',
    details: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })),
  })
}

function isOwner(project, userId) {
  return project.owner.toString() === userId
}

function isMember(project, userId) {
  return project.members.some((memberId) => memberId.toString() === userId)
}

function isFull(project) {
  return project.members.length >= project.maxMembers
}

// preenche o projeto e os utilizadores só com campos públicos
function populateInvitations(query) {
  return query.populate([
    { path: 'project', select: 'title maxMembers' },
    { path: 'user', select: USER_PUBLIC_FIELDS },
    { path: 'createdBy', select: USER_PUBLIC_FIELDS },
  ])
}

// avisa quem tem de decidir o convite ou, quando fica decidido, quem o criou
async function notifyInvitationChange(invitation, project, actorId) {
  let recipient = invitation.createdBy
  let type = 'invitation_declined'

  if (invitation.status === 'pending_owner') {
    recipient = project.owner
    type = 'approval_needed'
  }

  if (invitation.status === 'pending_user') {
    recipient = invitation.user
    type = 'invitation_received'
  }

  if (invitation.status === 'accepted') {
    type = 'invitation_accepted'
  }

  await Notification.create({
    user: recipient,
    actor: actorId,
    type,
    project: project._id,
    invitation: invitation._id,
  })
}

// devolve o motivo pelo qual o utilizador não pode entrar, ou null se puder
async function getJoinError(project, userId) {
  if (project.status === 'closed') {
    return 'Project is closed'
  }

  if (isMember(project, userId)) {
    return 'User is already a member of this project'
  }

  if (isFull(project)) {
    return 'Project is full'
  }

  // evita convites ou pedidos duplicados para o mesmo projeto
  const pendingInvitation = await Invitation.exists({
    project: project._id,
    user: userId,
    status: { $in: PENDING_STATUSES },
  })

  if (pendingInvitation) {
    return 'There is already a pending invitation for this user'
  }

  return null
}

// junta o utilizador ao projeto e fecha o convite
async function addMember(request, response, invitation, project) {
  const userId = invitation.user.toString()

  if (!isMember(project, userId)) {
    if (isFull(project)) {
      return response.status(409).json({ error: 'Project is full' })
    }

    project.members.push(invitation.user)
    await project.save()

    // avisa no chat do projeto que entrou um novo membro
    const newMember = await User.findById(invitation.user).select('name')
    await sendSystemMessage(project._id, `${newMember.name} entrou no projeto`)
  }

  invitation.status = 'accepted'
  await invitation.save()
  await notifyInvitationChange(invitation, project, request.userId)

  return response.json({ invitation: invitation.toJSON() })
}

// o dono aprova um convite de um membro ou um pedido para entrar
async function approveByOwner(request, response, invitation, project) {
  if (!isOwner(project, request.userId)) {
    return response.status(403).json({ error: 'Only the project owner can approve this' })
  }

  // convite de membro aprovado passa para o convidado decidir
  if (invitation.type === 'invite') {
    invitation.status = 'pending_user'
    await invitation.save()
    await notifyInvitationChange(invitation, project, request.userId)
    return response.json({ invitation: invitation.toJSON() })
  }

  return addMember(request, response, invitation, project)
}

// o convidado aceita um convite já aprovado
async function acceptByUser(request, response, invitation, project) {
  if (invitation.user.toString() !== request.userId) {
    return response.status(403).json({ error: 'Only the invited user can accept this' })
  }

  return addMember(request, response, invitation, project)
}

// carrega o convite e o respetivo projeto a partir do id na rota
async function findInvitationWithProject(request, response) {
  const result = invitationParamsSchema.safeParse(request.params)

  if (!result.success) {
    validationError(response, result.error)
    return null
  }

  const invitation = await Invitation.findById(result.data.id)

  if (!invitation) {
    response.status(404).json({ error: 'Invitation not found' })
    return null
  }

  const project = await Project.findById(invitation.project)

  if (!project) {
    response.status(404).json({ error: 'Project not found' })
    return null
  }

  return { invitation, project }
}

// membro ou dono convida um utilizador para o projeto
export async function createInvite(request, response, next) {
  const result = createInviteSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const { projectId, userId } = result.data
    const inviterId = request.userId
    const project = await Project.findById(projectId)

    if (!project) {
      return response.status(404).json({ error: 'Project not found' })
    }

    if (!isMember(project, inviterId)) {
      return response.status(403).json({ error: 'Only project members can invite' })
    }

    // em projetos owner_only os outros membros não podem convidar
    if (project.joinPolicy === 'owner_only' && !isOwner(project, inviterId)) {
      return response.status(403).json({ error: 'Only the project owner can invite' })
    }

    const userExists = await User.exists({ _id: userId })

    if (!userExists) {
      return response.status(404).json({ error: 'User not found' })
    }

    const joinError = await getJoinError(project, userId)

    if (joinError) {
      return response.status(409).json({ error: joinError })
    }

    // convite do dono vai logo para o utilizador; o de um membro espera pelo dono
    let status = 'pending_owner'

    if (isOwner(project, inviterId)) {
      status = 'pending_user'
    }

    const invitation = await Invitation.create({
      project: project._id,
      user: userId,
      createdBy: inviterId,
      type: 'invite',
      status,
    })
    await notifyInvitationChange(invitation, project, inviterId)

    return response.status(201).json({ invitation: invitation.toJSON() })
  } catch (error) {
    return next(error)
  }
}

// utilizador pede para entrar num projeto que aceita pedidos
export async function createRequest(request, response, next) {
  const result = createRequestSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const project = await Project.findById(result.data.projectId)

    if (!project) {
      return response.status(404).json({ error: 'Project not found' })
    }

    if (project.joinPolicy !== 'members') {
      return response.status(403).json({ error: 'This project only accepts invitations from the owner' })
    }

    const joinError = await getJoinError(project, request.userId)

    if (joinError) {
      return response.status(409).json({ error: joinError })
    }

    const invitation = await Invitation.create({
      project: project._id,
      user: request.userId,
      createdBy: request.userId,
      type: 'request',
      status: 'pending_owner',
    })
    await notifyInvitationChange(invitation, project, request.userId)

    return response.status(201).json({ invitation: invitation.toJSON() })
  } catch (error) {
    return next(error)
  }
}

// convites recebidos e pendentes de aprovação nos projetos de que o utilizador é dono
export async function listInvitations(request, response, next) {
  try {
    const ownedProjects = await Project.find({ owner: request.userId }).select('_id')
    const ownedProjectIds = ownedProjects.map((project) => project._id)

    const received = await populateInvitations(
      Invitation.find({ user: request.userId, status: 'pending_user' }).sort({ createdAt: -1 }),
    )

    const pendingApproval = await populateInvitations(
      Invitation.find({ project: { $in: ownedProjectIds }, status: 'pending_owner' }).sort({ createdAt: -1 }),
    )

    return response.json({
      received: received.map((invitation) => invitation.toJSON()),
      pendingApproval: pendingApproval.map((invitation) => invitation.toJSON()),
    })
  } catch (error) {
    return next(error)
  }
}

// aceita conforme o estado: o dono aprova ou o convidado aceita
export async function acceptInvitation(request, response, next) {
  try {
    const found = await findInvitationWithProject(request, response)

    if (!found) {
      return undefined
    }

    const { invitation, project } = found

    if (invitation.status === 'pending_owner') {
      return await approveByOwner(request, response, invitation, project)
    }

    if (invitation.status === 'pending_user') {
      return await acceptByUser(request, response, invitation, project)
    }

    return response.status(409).json({ error: 'Invitation is no longer pending' })
  } catch (error) {
    return next(error)
  }
}

// recusa feita pelo dono (pending_owner) ou pelo convidado (pending_user)
export async function declineInvitation(request, response, next) {
  try {
    const found = await findInvitationWithProject(request, response)

    if (!found) {
      return undefined
    }

    const { invitation, project } = found

    if (invitation.status === 'pending_owner' && !isOwner(project, request.userId)) {
      return response.status(403).json({ error: 'Only the project owner can decline this' })
    }

    if (invitation.status === 'pending_user' && invitation.user.toString() !== request.userId) {
      return response.status(403).json({ error: 'Only the invited user can decline this' })
    }

    if (!PENDING_STATUSES.includes(invitation.status)) {
      return response.status(409).json({ error: 'Invitation is no longer pending' })
    }

    invitation.status = 'declined'
    await invitation.save()
    await notifyInvitationChange(invitation, project, request.userId)

    return response.json({ invitation: invitation.toJSON() })
  } catch (error) {
    return next(error)
  }
}
