import mongoose from 'mongoose'
import { z } from 'zod'
import { authenticateToken } from '../middleware/auth.js'
import Message from '../models/Message.js'
import Project from '../models/Project.js'

const projectIdSchema = z.string().refine((value) => mongoose.isValidObjectId(value), 'Invalid id')

const joinChatSchema = z.object({
  projectId: projectIdSchema,
})

const sendMessageSchema = z.object({
  projectId: projectIdSchema,
  text: z.string().trim().min(1).max(2000),
})

// guardado ao arrancar para os controllers poderem enviar mensagens de sistema
let chatServer = null

function projectRoom(projectId) {
  return `project:${projectId}`
}

// confirma na base de dados que o utilizador ainda é membro do projeto
async function isProjectMember(projectId, userId) {
  const project = await Project.exists({ _id: projectId, members: userId })
  return Boolean(project)
}

// grava a mensagem e envia-a a todos os que têm o chat do projeto aberto
async function saveAndBroadcast(messageData) {
  const message = await Message.create(messageData)
  await message.populate({ path: 'sender', select: 'name' })

  if (chatServer) {
    chatServer.to(projectRoom(messageData.project)).emit('message:new', message.toJSON())
  }
}

// mensagem automática no chat, por exemplo quando alguém entra no projeto
export async function sendSystemMessage(projectId, text) {
  await saveAndBroadcast({ project: projectId, type: 'system', text })
}

// liga o chat ao servidor Socket.IO; só aceita ligações com token válido
export function registerChatSocket(io) {
  chatServer = io

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token

    if (!token) {
      return next(new Error('Authentication required'))
    }

    try {
      const user = await authenticateToken(token)

      if (!user) {
        return next(new Error('Invalid or expired token'))
      }

      socket.data.userId = user.id
      return next()
    } catch (error) {
      console.error('Socket authentication failed', error)
      return next(new Error('Authentication failed'))
    }
  })

  io.on('connection', (socket) => {
    // entra na sala do projeto para receber as mensagens em tempo real
    socket.on('chat:join', async (data) => {
      const result = joinChatSchema.safeParse(data)

      if (!result.success) {
        return socket.emit('chat:error', { error: 'Invalid request data' })
      }

      try {
        const { projectId } = result.data

        if (!(await isProjectMember(projectId, socket.data.userId))) {
          return socket.emit('chat:error', { error: 'Only project members can join the chat' })
        }

        socket.join(projectRoom(projectId))
        return socket.emit('chat:joined', { projectId })
      } catch (error) {
        console.error(error)
        return socket.emit('chat:error', { error: 'Internal server error' })
      }
    })

    socket.on('chat:leave', (data) => {
      const result = joinChatSchema.safeParse(data)

      if (!result.success) {
        return socket.emit('chat:error', { error: 'Invalid request data' })
      }

      return socket.leave(projectRoom(result.data.projectId))
    })

    // envia uma mensagem para o chat de um projeto de que o utilizador é membro
    socket.on('message:send', async (data) => {
      const result = sendMessageSchema.safeParse(data)

      if (!result.success) {
        return socket.emit('chat:error', { error: 'Invalid request data' })
      }

      try {
        const { projectId, text } = result.data

        if (!(await isProjectMember(projectId, socket.data.userId))) {
          return socket.emit('chat:error', { error: 'Only project members can send messages' })
        }

        return await saveAndBroadcast({
          project: projectId,
          sender: socket.data.userId,
          type: 'user',
          text,
        })
      } catch (error) {
        console.error(error)
        return socket.emit('chat:error', { error: 'Internal server error' })
      }
    })
  })
}
