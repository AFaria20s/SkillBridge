import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { listUsers } from '../controllers/userController.js'

export const usersRouter = (router) =>
  router
    .use(requireAuth)
    .get('/', listUsers)
