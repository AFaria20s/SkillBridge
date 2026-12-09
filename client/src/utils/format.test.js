import { describe, expect, it } from 'vitest'
import { formatRelative, pluralize, skillLevelLabel } from './format.js'

describe('skillLevelLabel', () => {
  it('devolve o nome do nível', () => {
    expect(skillLevelLabel(2)).toBe('Intermédio')
    expect(skillLevelLabel(7)).toBe('Nível 7')
  })
})

describe('formatRelative', () => {
  const now = new Date('2026-12-08T12:00:00Z').getTime()

  it('mostra minutos e horas recentes', () => {
    expect(formatRelative('2026-12-08T11:59:40Z', now)).toBe('agora')
    expect(formatRelative('2026-12-08T11:55:00Z', now)).toBe('há 5 min')
    expect(formatRelative('2026-12-08T09:00:00Z', now)).toBe('há 3 h')
    expect(formatRelative('2026-12-07T10:00:00Z', now)).toBe('ontem')
  })
})

describe('pluralize', () => {
  it('escolhe singular ou plural', () => {
    expect(pluralize(1, 'pessoa', 'pessoas')).toBe('1 pessoa')
    expect(pluralize(3, 'pessoa', 'pessoas')).toBe('3 pessoas')
  })
})
