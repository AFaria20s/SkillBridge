import { requireAuth } from '../middleware/auth.js'
import {
  acceptInvitation,
  createInvite,
  createRequest,
  declineInvitation,
  listInvitations,
} from '../controllers/invitationController.js'

// convites e pedidos para entrar em projetos (todas as rotas exigem login)
export const invitationsRouter = (router) =>
  router
    .use(requireAuth)
    .get('/', listInvitations)
    .post('/', createInvite)
    .post('/requests', createRequest)
    .post('/:id/accept', acceptInvitation)
    .post('/:id/decline', declineInvitation)
