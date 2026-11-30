import { apiRequest } from './client.js'

// últimas notificações do utilizador
export function listNotifications(token) {
  return apiRequest('/notifications', { token })
}

// número de notificações por ler, mostrado no sino
export function getUnreadCount(token) {
  return apiRequest('/notifications/unread-count', { token })
}

export function markNotificationAsRead(token, notificationId) {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: 'PATCH',
    token,
  })
}
