import { ipKeyGenerator, MemoryStore, rateLimit } from 'express-rate-limit'

const MINUTE = 60 * 1000
const stores = []

// os contadores ficam em memória: chega para uma única instância (Render grátis)
// e recomeçam do zero quando o servidor reinicia
function createLimiter({ windowMs, limit, keyGenerator, skipSuccessfulRequests = false }) {
  const store = new MemoryStore()
  stores.push(store)

  return rateLimit({
    windowMs,
    limit,
    store,
    keyGenerator,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // os testes automáticos desligam os limites (exceto os testes do próprio rate limit)
    skip: () => process.env.RATE_LIMIT_DISABLED === 'true',
    handler: (request, response) => {
      const resetTime = request.rateLimit?.resetTime
      const retryAfterSeconds = resetTime
        ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
        : Math.ceil(windowMs / 1000)

      response.status(429).json({
        error: 'Too many requests, please try again later',
        retryAfterSeconds,
      })
    },
  })
}

// email normalizado do pedido; sem email válido conta por IP
function emailKey(request) {
  const email = request.body?.email

  if (typeof email === 'string' && email.trim()) {
    return `email:${email.trim().toLowerCase()}`
  }

  return `ip:${ipKeyGenerator(request.ip)}`
}

// só contam as tentativas falhadas: quem entra à primeira não gasta tentativas
export const loginLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
})

export const registerLimiter = createLimiter({
  windowMs: 60 * MINUTE,
  limit: 5,
})

// por IP, para ninguém disparar pedidos em massa
export const forgotPasswordIpLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 5,
})

// por email, para não encher a caixa de correio de ninguém (nem gastar a quota do Brevo)
export const forgotPasswordEmailLimiter = createLimiter({
  windowMs: 60 * MINUTE,
  limit: 3,
  keyGenerator: emailKey,
})

// reenvio do email de confirmação: os mesmos limites da recuperação de senha
export const resendVerificationIpLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 5,
})

export const resendVerificationEmailLimiter = createLimiter({
  windowMs: 60 * MINUTE,
  limit: 3,
  keyGenerator: emailKey,
})

// clicar no link de confirmação
export const verifyEmailLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 10,
})

// cobre a verificação do link e a gravação da senha nova
export const resetPasswordLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 10,
})

export async function resetRateLimits() {
  await Promise.all(stores.map((store) => store.resetAll()))
}
