import { requireAuth } from '../middleware/auth.js'
import { getUserById, listUsers, updateMyProfile } from '../controllers/userController.js'

export const usersRouter = (router) =>
  router
    .use(requireAuth)
    .get('/', listUsers)
    .patch('/me', updateMyProfile)
    .get('/:id', getUserById)
