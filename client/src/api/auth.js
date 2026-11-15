import { apiRequest } from './client.js'

export function login(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

export function register({ name, email, password, course }) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: {
      name,
      email,
      password,
      ...(course ? { course } : {}),
    },
  })
}

export function fetchCurrentUser(token) {
  return apiRequest('/auth/me', { token })
}
