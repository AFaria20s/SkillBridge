import { getSuggestions } from '../controllers/matchingController.js'
import { requireAuth } from '../middleware/auth.js'

export const matchingRouter = (router) => router.use(requireAuth).get('/suggestions', getSuggestions)
