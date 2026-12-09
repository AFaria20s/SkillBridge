import { ApiError } from '../api/client.js'

export const UNEXPECTED_ERROR = 'Ocorreu um erro inesperado. Tenta novamente.'
export const SERVER_ERROR = 'O servidor falhou. Tenta novamente daqui a pouco.'

// erro de rede: o pedido nem chegou ao servidor
export function isNetworkError(error) {
  return error instanceof ApiError && error.status === 0
}

export function isAuthError(error) {
  return error instanceof ApiError && error.status === 401
}

/**
 * Traduz um erro da API para uma mensagem em português.
 * `messages` permite a cada domínio dar o seu texto por estado HTTP, ex.: { 404: 'Este projeto já não existe.' }.
 */
export function describeApiError(error, messages = {}) {
  if (!(error instanceof ApiError)) {
    return UNEXPECTED_ERROR
  }

  if (error.status === 0) {
    return error.message
  }

  if (messages[error.status]) {
    return messages[error.status]
  }

  if (error.status >= 500) {
    return SERVER_ERROR
  }

  return error.message || UNEXPECTED_ERROR
}
