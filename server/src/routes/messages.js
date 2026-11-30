import { requireAuth } from '../middleware/auth.js'
import { listMessages } from '../controllers/messageController.js'

// histórico do chat de um projeto (o router recebe o :projectId da rota em app.js)
export const messagesRouter = (router) =>
  router
    .use(requireAuth)
    .get('/', listMessages)
