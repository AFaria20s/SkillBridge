import { z } from 'zod'
import Invitation, { INVITATION_STATUSES } from '../models/Invitation.js'
import Project from '../models/Project.js'
import User from '../models/User.js'
import { calculateCompatibility } from '../services/matchingService.js'

const USER_PUBLIC_FIELDS = 'name course skills availability'
const PENDING_STATUSES = INVITATION_STATUSES.filter((status) => status.startsWith('pending_'))
const suggestionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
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

export async function getSuggestions(request, response, next) {
  const query = suggestionsQuerySchema.safeParse(request.query)

  if (!query.success) {
    return validationError(response, query.error)
  }

  try {
    const user = await User.findById(request.userId).select('skills availability')

    if (!user) {
      return response.status(404).json({ error: 'User not found' })
    }

    const pendingProjectIds = await Invitation.distinct('project', {
      user: user._id,
      status: { $in: PENDING_STATUSES },
    })
    const { page, limit } = query.data
    const projects = await Project.find({
      status: 'open',
      members: { $ne: user._id },
      _id: { $nin: pendingProjectIds },
      $expr: {
        $lt: [
          { $size: { $ifNull: ['$members', []] } },
          { $ifNull: ['$maxMembers', 4] },
        ],
      },
    })
      .populate({ path: 'owner', select: USER_PUBLIC_FIELDS })
      .populate({ path: 'members', select: USER_PUBLIC_FIELDS })

    const suggestions = projects
      .map((project) => ({
        project: project.toJSON(),
        compatibility: calculateCompatibility(user, project),
      }))
      .sort((left, right) => {
        const scoreDifference = (right.compatibility.score ?? -1) - (left.compatibility.score ?? -1)
        return scoreDifference || right.project.createdAt.getTime() - left.project.createdAt.getTime()
      })

    const total = suggestions.length
    const start = (page - 1) * limit

    return response.json({
      suggestions: suggestions.slice(start, start + limit),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    return next(error)
  }
}
