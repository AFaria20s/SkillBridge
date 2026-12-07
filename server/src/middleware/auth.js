import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import User from '../models/User.js'

// devolve o utilizador do token, ou null se o token não servir:
// assinatura inválida ou expirada, utilizador apagado, ou sessão terminada
// por uma mudança de senha. Erros da base de dados são lançados (500, não 401).
export async function authenticateToken(token) {
  let payload

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return null
  }

  if (!mongoose.isValidObjectId(payload.sub)) {
    return null
  }

  const user = await User.findById(payload.sub).select('+passwordChangedAt')

  if (!user) {
    return null
  }

  // o iat do JWT está em segundos; um token do mesmo segundo da mudança continua válido
  if (user.passwordChangedAt) {
    const changedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000)

    if (payload.iat < changedAtSeconds) {
      return null
    }
  }

  return user
}

export async function requireAuth(request, response, next) {
  const authorization = request.get('Authorization')
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : null

  if (!token) {
    return response.status(401).json({ error: 'Authentication required' })
  }

  try {
    const user = await authenticateToken(token)

    if (!user) {
      return response.status(401).json({ error: 'Invalid or expired token' })
    }

    request.userId = user.id
    return next()
  } catch (error) {
    return next(error)
  }
}
