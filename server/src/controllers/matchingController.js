import Project from '../models/Project.js'
import User from '../models/User.js'
import { calculateCompatibility } from '../services/matchingService.js'

const USER_PUBLIC_FIELDS = 'name course skills availability'

export async function getSuggestions(request, response, next) {
  try {
    const user = await User.findById(request.userId).select('skills availability')

    if (!user) {
      return response.status(404).json({ error: 'User not found' })
    }

    const projects = await Project.find({
      status: 'open',
      members: { $ne: user._id },
    })
      .populate({ path: 'owner', select: USER_PUBLIC_FIELDS })
      .populate({ path: 'members', select: USER_PUBLIC_FIELDS })

    const suggestions = projects
      .filter((project) => project.members.length < project.maxMembers)
      .map((project) => ({
        project: project.toJSON(),
        compatibility: calculateCompatibility(user, project),
      }))
      .sort((left, right) => {
        const scoreDifference = (right.compatibility.score ?? -1) - (left.compatibility.score ?? -1)
        return scoreDifference || right.project.createdAt.getTime() - left.project.createdAt.getTime()
      })

    return response.json({ suggestions })
  } catch (error) {
    return next(error)
  }
}
