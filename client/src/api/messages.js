import { apiRequest } from './client.js'

// últimas mensagens do chat de um projeto, da mais antiga para a mais recente
export function listMessages(token, projectId) {
  return apiRequest(`/projects/${projectId}/messages`, { token })
}
