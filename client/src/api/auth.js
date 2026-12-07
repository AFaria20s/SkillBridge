import { apiRequest } from './client.js'

export function login({ email, password, rememberMe = false }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password, rememberMe },
  })
}

export function register({ name, email, password, course, bio }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: {
      name,
      email,
      password,
      ...(course ? { course } : {}),
      ...(bio ? { bio } : {}),
    },
  })
}

export function fetchCurrentUser(token) {
  return apiRequest('/auth/me', { token })
}

export function requestPasswordReset(email) {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  })
}

export function verifyEmail(token) {
  return apiRequest('/auth/verify-email', {
    method: 'POST',
    body: { token },
  })
}

export function resendVerification(email) {
  return apiRequest('/auth/resend-verification', {
    method: 'POST',
    body: { email },
  })
}

export function checkResetToken(token) {
  return apiRequest('/auth/reset-password/check', {
    method: 'POST',
    body: { token },
  })
}

export function resetPassword({ token, password }) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: { token, password },
  })
}
