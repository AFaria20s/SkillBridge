import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
})

const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(100),
  course: z.string().trim().max(150).optional(),
  bio: z.string().trim().max(500).optional(),
})

function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: '7d',
  })
}

function validationError(response, error) {
  return response.status(400).json({
    error: 'Invalid request data',
    details: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })),
  })
}

export async function register(request, response, next) {
  const result = registerSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const { name, email, password, course, bio } = result.data
    const existingUser = await User.findOne({ email })

    if (existingUser) {
      return response.status(409).json({ error: 'Email is already registered' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({
      name,
      email,
      passwordHash,
      course,
      bio,
    })

    return response.status(201).json({
      user: user.toJSON(),
      token: createToken(user.id),
    })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ error: 'Email is already registered' })
    }

    return next(error)
  }
}

export async function login(request, response, next) {
  const result = credentialsSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const { email, password } = result.data
    const user = await User.findOne({ email }).select('+passwordHash')

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ error: 'Invalid email or password' })
    }

    return response.json({
      user: user.toJSON(),
      token: createToken(user.id),
    })
  } catch (error) {
    return next(error)
  }
}

export async function getCurrentUser(request, response, next) {
  try {
    const user = await User.findById(request.userId)

    if (!user) {
      return response.status(404).json({ error: 'User not found' })
    }

    return response.json({ user: user.toJSON() })
  } catch (error) {
    return next(error)
  }
}

export const authRouter = (router) =>
  router
    .post('/register', register)
    .post('/login', login)
    .get('/me', requireAuth, getCurrentUser)
