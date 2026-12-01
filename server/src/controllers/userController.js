import mongoose from 'mongoose'
import { z } from 'zod'
import User, { AVAILABILITY_DAYS, AVAILABILITY_PERIODS } from '../models/User.js'
import { SKILL_LEVEL_MAX, SKILL_LEVEL_MIN } from '../utils/skills.js'

const USER_PUBLIC_FIELDS = 'name course bio skills availability'

const listUsersQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  skill: z.union([z.string(), z.array(z.string())]).optional(),
})

const skillSchema = z.object({
  name: z.string().trim().min(1).max(50),
  level: z.number().int().min(SKILL_LEVEL_MIN).max(SKILL_LEVEL_MAX),
})

const availabilitySlotSchema = z.object({
  day: z.enum(AVAILABILITY_DAYS),
  period: z.enum(AVAILABILITY_PERIODS),
})

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    course: z.string().trim().max(150).optional(),
    bio: z.string().trim().max(500).optional(),
    skills: z
      .array(skillSchema)
      .max(30)
      .refine(
        (skills) => new Set(skills.map((skill) => skill.name.toLowerCase())).size === skills.length,
        'Duplicate skills are not allowed',
      )
      .optional(),
    availability: z
      .array(availabilitySlotSchema)
      .max(AVAILABILITY_DAYS.length * AVAILABILITY_PERIODS.length)
      // remove células repetidas
      .transform((slots) =>
        slots.filter(
          (slot, index) =>
            slots.findIndex((other) => other.day === slot.day && other.period === slot.period) === index,
        ),
      )
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required')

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

export async function updateMyProfile(request, response, next) {
  const result = updateProfileSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const user = await User.findByIdAndUpdate(
      request.userId,
      { $set: result.data },
      { returnDocument: 'after', runValidators: true },
    )

    if (!user) {
      return response.status(404).json({ error: 'User not found' })
    }

    return response.json({ user: user.toJSON() })
  } catch (error) {
    return next(error)
  }
}

export async function getUserById(request, response, next) {
  const { id } = request.params

  if (!mongoose.isValidObjectId(id)) {
    return response.status(400).json({ error: 'Invalid user id' })
  }

  try {
    const user = await User.findById(id).select(USER_PUBLIC_FIELDS)

    if (!user) {
      return response.status(404).json({ error: 'User not found' })
    }

    return response.json({ user: user.toJSON() })
  } catch (error) {
    return next(error)
  }
}
