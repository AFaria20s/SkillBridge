import { apiRequest } from './client.js'

export function updateMyProfile(token, changes) {
  return apiRequest('/users/me', {
    method: 'PATCH',
    body: changes,
    token,
  })
}

export function getUser(token, userId) {
  return apiRequest(`/users/${userId}`, { token })
}
