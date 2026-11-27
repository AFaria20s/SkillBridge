import { z } from 'zod'
import User from '../models/User.js'

const USER_PUBLIC_FIELDS = 'name course bio skills'

const listUsersQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  skill: z.union([z.string(), z.array(z.string())]).optional(),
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

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parseSkillList(value) {
  const rawValues = Array.isArray(value) ? value : value ? [value] : []
  const skillNames = []

  for (const rawValue of rawValues) {
    for (const part of String(rawValue).split(',')) {
      const name = part.trim()

      if (name && !skillNames.some((existing) => existing.toLowerCase() === name.toLowerCase())) {
        skillNames.push(name)
      }
    }
  }

  return skillNames
}

function buildSkillsFilter(skillNames) {
  const conditions = skillNames.map((name) => ({
    skills: { $elemMatch: { name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' } } },
  }))

  if (conditions.length === 0) {
    return null
  }

  // When several skills are requested, the user must have all of them.
  return conditions.length === 1 ? conditions[0] : { $and: conditions }
}

export async function listUsers(request, response, next) {
  const result = listUsersQuerySchema.safeParse(request.query)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const { search, skill } = result.data
    const conditions = []

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i')
      conditions.push({
        $or: [{ name: pattern }, { skills: { $elemMatch: { name: pattern } } }],
      })
    }

    const skillsFilter = buildSkillsFilter(parseSkillList(skill))

    if (skillsFilter) {
      conditions.push(skillsFilter)
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {}

    const users = await User.find(filter)
      .select(USER_PUBLIC_FIELDS)
      .sort({ createdAt: -1 })

    return response.json({ users: users.map((user) => user.toJSON()) })
  } catch (error) {
    return next(error)
  }
}
