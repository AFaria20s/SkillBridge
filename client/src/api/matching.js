import { apiRequest } from './client.js'

export function listProjectSuggestions(token, { page = 1, limit = 20 } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })

  return apiRequest(`/matching/suggestions?${params}`, { token })
}
