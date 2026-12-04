import crypto from 'node:crypto'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import User from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { sendPasswordResetEmail } from '../services/mailer.js'

const passwordSchema = z.string().min(8).max(128)

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: passwordSchema,
  // "lembrar neste dispositivo": sessão longa em vez de curta
  rememberMe: z.boolean().optional().default(false),
})

const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(100),
  course: z.string().trim().max(150).optional(),
  bio: z.string().trim().max(500).optional(),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
})

const resetTokenSchema = z.object({
  token: z.string().trim().min(1),
})

const resetPasswordSchema = resetTokenSchema.extend({
  password: passwordSchema,
})

const INVALID_RESET_TOKEN = 'Invalid or expired reset token'

const DEFAULT_SESSION_DURATION = '1d'
const DEFAULT_REMEMBERED_SESSION_DURATION = '30d'
const DEFAULT_RESET_TOKEN_MINUTES = 60

function createToken(userId, { rememberMe = false } = {}) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured')
  }

  const expiresIn = rememberMe
    ? process.env.JWT_REMEMBER_EXPIRES_IN || DEFAULT_REMEMBERED_SESSION_DURATION
    : process.env.JWT_EXPIRES_IN || DEFAULT_SESSION_DURATION

  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn,
  })
}

function resetTokenMinutes() {
  const minutes = Number(process.env.PASSWORD_RESET_TOKEN_MINUTES)
  return Number.isFinite(minutes) && minutes > 0 ? minutes : DEFAULT_RESET_TOKEN_MINUTES
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// utilizador dono de um token de recuperação ainda válido (ou null)
function findUserByResetToken(token) {
  return User.findOne({
    passwordResetTokenHash: hashResetToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  })
}

function buildResetUrl(token) {
  const baseUrl = process.env.APP_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173'
  const url = new URL('/redefinir-palavra-passe', baseUrl)
  url.searchParams.set('token', token)
  return url.toString()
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
    const { name, email, password, course, bio, rememberMe } = result.data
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
      token: createToken(user.id, { rememberMe }),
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
    const { email, password, rememberMe } = result.data
    const user = await User.findOne({ email }).select('+passwordHash')

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({ error: 'Invalid email or password' })
    }

    return response.json({
      user: user.toJSON(),
      token: createToken(user.id, { rememberMe }),
    })
  } catch (error) {
    return next(error)
  }
}

// responde sempre da mesma forma para não revelar que emails estão registados
const FORGOT_PASSWORD_MESSAGE =
  'If an account exists for this email, a password reset link has been sent'

export async function forgotPassword(request, response, next) {
  const result = forgotPasswordSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const user = await User.findOne({ email: result.data.email.toLowerCase() })

    if (user) {
      const token = crypto.randomBytes(32).toString('hex')
      const expiresInMinutes = resetTokenMinutes()

      // um pedido novo substitui qualquer link anterior
      user.passwordResetTokenHash = hashResetToken(token)
      user.passwordResetExpiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000)
      await user.save()

      try {
        await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          resetUrl: buildResetUrl(token),
          expiresInMinutes,
        })
      } catch (error) {
        // uma falha no envio não pode mudar a resposta (revelaria que o email existe)
        console.error('Unable to send password reset email', error)
      }
    }

    return response.json({ message: FORGOT_PASSWORD_MESSAGE })
  } catch (error) {
    return next(error)
  }
}

// diz se o link ainda serve, sem o gastar (a página verifica-o ao abrir)
export async function checkResetToken(request, response, next) {
  const result = resetTokenSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const user = await findUserByResetToken(result.data.token)

    if (!user) {
      return response.status(400).json({ error: INVALID_RESET_TOKEN })
    }

    return response.json({ valid: true })
  } catch (error) {
    return next(error)
  }
}

export async function resetPassword(request, response, next) {
  const result = resetPasswordSchema.safeParse(request.body)

  if (!result.success) {
    return validationError(response, result.error)
  }

  try {
    const { token, password } = result.data
    const user = await findUserByResetToken(token)

    if (!user) {
      return response.status(400).json({ error: INVALID_RESET_TOKEN })
    }

    user.passwordHash = await bcrypt.hash(password, 12)
    // o link só pode ser usado uma vez
    user.passwordResetTokenHash = undefined
    user.passwordResetExpiresAt = undefined
    await user.save()

    return response.json({ message: 'Password has been reset' })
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
    .post('/forgot-password', forgotPassword)
    .post('/reset-password/check', checkResetToken)
    .post('/reset-password', resetPassword)
    .get('/me', requireAuth, getCurrentUser)
