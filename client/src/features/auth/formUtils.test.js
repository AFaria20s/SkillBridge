import { describe, expect, it } from 'vitest'
import { ApiError } from '../../api/client.js'
import { describeAuthError, translateFieldErrors, validateLogin, validateRegister } from './formUtils.js'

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

  it('usa uma mensagem genérica para erros que não vêm da API', () => {
    expect(describeAuthError(new Error('x'))).toBe('Ocorreu um erro inesperado. Tenta novamente.')
  })
})
