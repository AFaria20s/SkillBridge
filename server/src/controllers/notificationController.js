import mongoose from 'mongoose'
import { z } from 'zod'
import Notification from '../models/Notification.js'

const USER_PUBLIC_FIELDS = 'name course'
const NOTIFICATIONS_LIMIT = 50

const notificationParamsSchema = z.object({
  id: z.string().refine((value) => mongoose.isValidObjectId(value), 'Invalid id'),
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

// últimas notificações do utilizador, das mais recentes para as mais antigas
export async function listNotifications(request, response, next) {
  try {
    const notifications = await Notification.find({ user: request.userId })
      .sort({ createdAt: -1 })
      .limit(NOTIFICATIONS_LIMIT)
      .populate([
        { path: 'actor', select: USER_PUBLIC_FIELDS },
        { path: 'project', select: 'title' },
      ])

    return response.json({ notifications: notifications.map((notification) => notification.toJSON()) })
  } catch (error) {
    return next(error)
  }
}

// número de notificações por ler, usado no sino
export async function countUnreadNotifications(request, response, next) {
  try {
    const count = await Notification.countDocuments({ user: request.userId, read: false })

    return response.json({ count })
  } catch (error) {
    return next(error)
  }
}

// marca uma notificação do próprio utilizador como lida
export async function markNotificationAsRead(request, response, next) {
  const result = notificationParamsSchema.safeParse(request.params)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const notification = await Notification.findOne({ _id: result.data.id, user: request.userId })

    if (!notification) {
      return response.status(404).json({ error: 'Notification not found' })
    }

    notification.read = true
    await notification.save()

    return response.json({ notification: notification.toJSON() })
  } catch (error) {
    return next(error)
  }
}
