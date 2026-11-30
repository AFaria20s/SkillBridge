import { apiRequest } from './client.js'

// convites recebidos e convites/pedidos à espera de aprovação do dono
export function listInvitations(token) {
  return apiRequest('/invitations', { token })
}

export function acceptInvitation(token, invitationId) {
  return apiRequest(`/invitations/${invitationId}/accept`, {
    method: 'POST',
    token,
  })
}

export function declineInvitation(token, invitationId) {
  return apiRequest(`/invitations/${invitationId}/decline`, {
    method: 'POST',
    token,
  })
}
