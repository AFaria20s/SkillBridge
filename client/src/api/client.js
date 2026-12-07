const API_BASE_URL = '/api'
const TOKEN_STORAGE_KEY = 'skillbridge.token'

export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = {}, retryAfterSeconds = null, code = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
    // código específico do servidor, ex.: 'EMAIL_NOT_VERIFIED'
    this.code = code
    // só nas respostas 429 (demasiados pedidos): quanto falta para poder tentar outra vez
    this.retryAfterSeconds = retryAfterSeconds
  }
}

function readFrom(storageName) {
  try {
    return window[storageName].getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeTo(storageName, token) {
  try {
    if (token) {
      window[storageName].setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window[storageName].removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Sem acesso ao storage (modo privado, por exemplo): a sessão fica só em memória.
  }
}

export function getStoredToken() {
  return readFrom('localStorage') ?? readFrom('sessionStorage')
}

// "lembrar neste dispositivo" guarda no localStorage (sobrevive a fechar o browser);
// sem essa opção vai para o sessionStorage e desaparece ao fechar o separador
export function storeToken(token, { remember = false } = {}) {
  writeTo('localStorage', token && remember ? token : null)
  writeTo('sessionStorage', token && !remember ? token : null)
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
      retryAfterSeconds: Number.isFinite(payload?.retryAfterSeconds) ? payload.retryAfterSeconds : null,
      code: typeof payload?.code === 'string' ? payload.code : null,
    })
  }

  return payload
}
