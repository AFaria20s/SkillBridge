import { requireAuth } from '../middleware/auth.js'
import {
  countUnreadNotifications,
  listNotifications,
  markNotificationAsRead,
} from '../controllers/notificationController.js'

// notificações do utilizador autenticado (todas as rotas exigem login)
export const notificationsRouter = (router) =>
  router
    .use(requireAuth)
    .get('/', listNotifications)
    .get('/unread-count', countUnreadNotifications)
    .patch('/:id/read', markNotificationAsRead)
