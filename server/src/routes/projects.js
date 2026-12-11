import { requireAuth } from '../middleware/auth.js'
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from '../controllers/projectController.js'

// projetos (todas as rotas exigem login; editar e apagar só o dono)
export const projectsRouter = (router) =>
  router
    .use(requireAuth)
    .get('/', listProjects)
    .post('/', createProject)
    .get('/:id', getProject)
    .patch('/:id', updateProject)
    .delete('/:id', deleteProject)
