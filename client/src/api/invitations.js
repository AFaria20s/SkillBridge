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

// convite de um membro ou do dono a um utilizador
export function createInvite(token, projectId, userId) {
  return apiRequest('/invitations', {
    method: 'POST',
    body: { projectId, userId },
    token,
  })
}

// pedido do próprio utilizador para entrar num projeto
export function requestToJoin(token, projectId) {
  return apiRequest('/invitations/requests', {
    method: 'POST',
    body: { projectId },
    token,
  })
}
