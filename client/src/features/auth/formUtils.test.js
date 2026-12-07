import { describe, expect, it } from 'vitest'
import { ApiError } from '../../api/client.js'
import {
  describeAuthError,
  isExpiredResetLink,
  translateFieldErrors,
  validateForgotPassword,
  validateLogin,
  validateRegister,
  validateResetPassword,
} from './formUtils.js'

const validRegister = {
  name: 'Ana',
  email: 'ana@teste.pt',
  course: '',
  password: 'password123',
  confirmPassword: 'password123',
}

describe('validateLogin', () => {
  it('não devolve erros com dados válidos', () => {
    expect(validateLogin({ email: 'ana@teste.pt', password: 'x' })).toEqual({})
  })

  it('assinala email inválido e password em falta', () => {
    const errors = validateLogin({ email: 'ana', password: '' })

    expect(errors.email).toBe('Introduz um email válido.')
    expect(errors.password).toBe('Indica a tua senha.')
  })
})

describe('validateRegister', () => {
  it('não devolve erros com dados válidos', () => {
    expect(validateRegister(validRegister)).toEqual({})
  })

  it('assinala nome curto, password curta e passwords diferentes', () => {
    const errors = validateRegister({ ...validRegister, name: 'A', password: '123', confirmPassword: '456' })

    expect(errors.name).toBe('O nome tem de ter pelo menos 2 caracteres.')
    expect(errors.password).toBe('A senha tem de ter pelo menos 8 caracteres.')
    expect(errors.confirmPassword).toBe('As senhas não coincidem.')
  })
})

describe('validateRegister (bio)', () => {
  it('aceita a bio vazia e recusa mais de 500 caracteres', () => {
    expect(validateRegister({ ...validRegister, bio: '' })).toEqual({})
    expect(validateRegister({ ...validRegister, bio: 'a'.repeat(501) }).bio).toBe(
      'A bio não pode ter mais de 500 caracteres.',
    )
  })
})

describe('validateForgotPassword', () => {
  it('exige um email válido', () => {
    expect(validateForgotPassword({ email: 'ana@teste.pt' })).toEqual({})
    expect(validateForgotPassword({ email: '' }).email).toBe('Indica o teu email.')
    expect(validateForgotPassword({ email: 'ana' }).email).toBe('Introduz um email válido.')
  })
})

describe('validateResetPassword', () => {
  it('aplica as mesmas regras de uma senha nova', () => {
    expect(validateResetPassword({ password: 'password123', confirmPassword: 'password123' })).toEqual({})

    const errors = validateResetPassword({ password: '123', confirmPassword: '456' })
    expect(errors.password).toBe('A senha tem de ter pelo menos 8 caracteres.')
    expect(errors.confirmPassword).toBe('As senhas não coincidem.')
  })
})

describe('isExpiredResetLink', () => {
  it('só considera expirado um 400 sem erros de campos', () => {
    expect(isExpiredResetLink(new ApiError('x', { status: 400 }))).toBe(true)
    expect(isExpiredResetLink(new ApiError('x', { status: 400, fieldErrors: { password: 'x' } }))).toBe(false)
    expect(isExpiredResetLink(new ApiError('x', { status: 500 }))).toBe(false)
  })
})

describe('translateFieldErrors', () => {
  it('traduz os campos conhecidos e usa uma mensagem genérica nos outros', () => {
    const translated = translateFieldErrors({ email: 'Invalid email', outro: 'x' })

    expect(translated).toEqual({ email: 'Introduz um email válido.', outro: 'Valor inválido.' })
  })
})

describe('describeAuthError', () => {
  it('escolhe a mensagem conforme o estado HTTP', () => {
    expect(describeAuthError(new ApiError('x', { status: 401 }))).toBe('Email ou senha incorretos.')
    expect(describeAuthError(new ApiError('x', { status: 409 }))).toBe('Este email já está registado.')
    expect(describeAuthError(new ApiError('x', { status: 500 }))).toBe('O servidor falhou. Tenta novamente daqui a pouco.')
  })

  it('diz quanto tempo esperar quando há demasiadas tentativas', () => {
    expect(describeAuthError(new ApiError('x', { status: 429, retryAfterSeconds: 600 }))).toBe(
      'Fizeste demasiadas tentativas. Tenta novamente daqui a 10 minutos.',
    )
    expect(describeAuthError(new ApiError('x', { status: 429, retryAfterSeconds: 20 }))).toBe(
      'Fizeste demasiadas tentativas. Tenta novamente daqui a 1 minuto.',
    )
    expect(describeAuthError(new ApiError('x', { status: 429 }))).toBe(
      'Fizeste demasiadas tentativas. Espera um pouco e tenta novamente.',
    )
  })

  it('usa uma mensagem genérica para erros que não vêm da API', () => {
    expect(describeAuthError(new Error('x'))).toBe('Ocorreu um erro inesperado. Tenta novamente.')
  })
})
