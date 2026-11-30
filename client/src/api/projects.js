import { apiRequest } from './client.js'

export function listProjects(token, { search, skill, status } = {}) {
  const params = new URLSearchParams()

  if (search?.trim()) {
    params.set('search', search.trim())
  }

  if (skill?.trim()) {
    params.set('skill', skill.trim())
  }

  if (status) {
    params.set('status', status)
  }

  const query = params.toString()

  return apiRequest(`/projects${query ? `?${query}` : ''}`, { token })
}

export function createProject(token, project) {
  return apiRequest('/projects', {
    method: 'POST',
    body: project,
    token,
  })
}

export function getProject(token, projectId) {
  return apiRequest(`/projects/${projectId}`, { token })
}

export function updateProject(token, projectId, changes) {
  return apiRequest(`/projects/${projectId}`, {
    method: 'PATCH',
    body: changes,
    token,
  })
}

export function deleteProject(token, projectId) {
  return apiRequest(`/projects/${projectId}`, {
    method: 'DELETE',
    token,
  })
}
