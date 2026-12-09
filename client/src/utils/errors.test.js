import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client.js'
import { SERVER_ERROR, UNEXPECTED_ERROR, describeApiError } from './errors.js'

describe('describeApiError', () => {
  it('usa a mensagem do domínio para o estado HTTP', () => {
    expect(describeApiError(new ApiError('x', { status: 404 }), { 404: 'Não existe.' })).toBe('Não existe.')
  })

  it('mantém a mensagem de rede e usa textos genéricos no resto', () => {
    expect(describeApiError(new ApiError('Sem ligação', { status: 0 }))).toBe('Sem ligação')
    expect(describeApiError(new ApiError('x', { status: 503 }))).toBe(SERVER_ERROR)
    expect(describeApiError(new Error('boom'))).toBe(UNEXPECTED_ERROR)
  })
})
