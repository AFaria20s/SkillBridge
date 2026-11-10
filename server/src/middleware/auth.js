import jwt from 'jsonwebtoken'

export function requireAuth(request, response, next) {
  const authorization = request.get('Authorization')
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : null

  if (!token) {
    return response.status(401).json({ error: 'Authentication required' })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    request.userId = payload.sub
    return next()
  } catch {
    return response.status(401).json({ error: 'Invalid or expired token' })
  }
}
