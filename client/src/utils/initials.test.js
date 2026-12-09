import { describe, expect, it } from 'vitest'
import { getInitials } from './initials.js'

describe('getInitials', () => {
  it('usa a primeira letra dos dois primeiros nomes', () => {
    expect(getInitials('Ana Maria Silva')).toBe('AM')
  })

  it('usa as duas primeiras letras quando só há um nome', () => {
    expect(getInitials('rui')).toBe('RU')
  })

  it('devolve "?" sem nome', () => {
    expect(getInitials('  ')).toBe('?')
    expect(getInitials(undefined)).toBe('?')
  })
})
