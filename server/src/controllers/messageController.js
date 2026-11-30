import mongoose from 'mongoose'
import { z } from 'zod'
import Message from '../models/Message.js'
import Project from '../models/Project.js'

const MESSAGES_LIMIT = 100

const messagesParamsSchema = z.object({
  projectId: z.string().refine((value) => mongoose.isValidObjectId(value), 'Invalid id'),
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

// histórico do chat do projeto, só para membros, da mensagem mais antiga para a mais recente
export async function listMessages(request, response, next) {
  const result = messagesParamsSchema.safeParse(request.params)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const project = await Project.findById(result.data.projectId).select('members')

    if (!project) {
      return response.status(404).json({ error: 'Project not found' })
    }

    const isMember = project.members.some((memberId) => memberId.toString() === request.userId)

    if (!isMember) {
      return response.status(403).json({ error: 'Only project members can see the chat' })
    }

    // vai buscar as últimas mensagens e depois põe-nas por ordem cronológica
    const messages = await Message.find({ project: project._id })
      .sort({ createdAt: -1 })
      .limit(MESSAGES_LIMIT)
      .populate({ path: 'sender', select: 'name' })

    messages.reverse()

    return response.json({ messages: messages.map((message) => message.toJSON()) })
  } catch (error) {
    return next(error)
  }
}
