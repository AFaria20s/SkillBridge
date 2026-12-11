import { requireAuth } from '../middleware/auth.js'
import {
  forgotPasswordEmailLimiter,
  forgotPasswordIpLimiter,
  loginLimiter,
  registerLimiter,
  resendVerificationEmailLimiter,
  resendVerificationIpLimiter,
  resetPasswordLimiter,
  verifyEmailLimiter,
} from '../middleware/rateLimit.js'
import {
  checkResetToken,
  forgotPassword,
  getCurrentUser,
  login,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js'

// registo, login, recuperação de senha e confirmação de email (com rate limit)
export const authRouter = (router) =>
  router
    .post('/register', registerLimiter, register)
    .post('/login', loginLimiter, login)
    .post('/forgot-password', forgotPasswordIpLimiter, forgotPasswordEmailLimiter, forgotPassword)
    .post('/reset-password/check', resetPasswordLimiter, checkResetToken)
    .post('/reset-password', resetPasswordLimiter, resetPassword)
    .post('/verify-email', verifyEmailLimiter, verifyEmail)
    .post(
      '/resend-verification',
      resendVerificationIpLimiter,
      resendVerificationEmailLimiter,
      resendVerification,
    )
    .get('/me', requireAuth, getCurrentUser)
