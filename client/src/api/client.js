const API_BASE_URL = '/api'
const TOKEN_STORAGE_KEY = 'skillbridge.token'

export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = {} } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function storeToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Sem acesso ao localStorage (modo privado, por exemplo): a sessão fica só em memória.
  }
}

async function readPayload(response) {
  const contentType = response.headers.get('content-type') || ''

  if (!contentType.includes('application/json')) {
    return null
  }

  try {
    return await response.json()
  } catch {
    return null
  }
}

function toFieldErrors(payload) {
  if (!Array.isArray(payload?.details)) {
    return {}
  }

  const fieldErrors = {}

  for (const detail of payload.details) {
    if (typeof detail?.field === 'string' && detail.field) {
      fieldErrors[detail.field] = detail.message ?? 'Valor inválido.'
    }
  }

  return fieldErrors
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      'Não foi possível ligar ao servidor. Verifica a tua ligação e tenta novamente.',
    )
  }

  const payload = await readPayload(response)

  if (!response.ok) {
    throw new ApiError(payload?.error || 'Ocorreu um erro inesperado.', {
      status: response.status,
      fieldErrors: toFieldErrors(payload),
    })
  }

  return payload
}
