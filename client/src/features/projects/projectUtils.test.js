import { describe, expect, it } from 'vitest'
import { ApiError } from '../../api/client.js'
import { describeProjectError, translateProjectFieldErrors, validateProject } from './projectUtils.js'

const validProject = {
  title: 'App de horários',
  description: 'Uma app para organizar horários',
  maxMembers: '4',
  requiredSkills: [],
}

describe('validateProject', () => {
  it('não devolve erros com dados válidos', () => {
    expect(validateProject(validProject)).toEqual({})
  })

  it('assinala título curto, descrição vazia e número de membros fora dos limites', () => {
    const errors = validateProject({ ...validProject, title: 'AB', description: '  ', maxMembers: '25' })

    expect(errors.title).toBe('O título tem de ter pelo menos 3 caracteres.')
    expect(errors.description).toBe('Descreve o projeto e o que procuras.')
    expect(errors.maxMembers).toBe('Escolhe um número de membros entre 2 e 20.')
  })
})

describe('translateProjectFieldErrors', () => {
  it('junta os erros de campos aninhados no campo principal', () => {
    const translated = translateProjectFieldErrors({ 'requiredSkills.0.name': 'Too short' })

    expect(translated).toEqual({ requiredSkills: 'Verifica as competências (máximo 20, nível de 1 a 5).' })
  })
})

describe('describeProjectError', () => {
  it('escolhe a mensagem conforme o estado HTTP', () => {
    expect(describeProjectError(new ApiError('x', { status: 403 }))).toBe('Só o dono do projeto pode fazer esta alteração.')
    expect(describeProjectError(new ApiError('x', { status: 404 }))).toBe('Este projeto já não existe.')
  })
})
