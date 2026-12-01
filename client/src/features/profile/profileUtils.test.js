import { describe, expect, it } from 'vitest'
import { addSkill, buildSkillOptions, cycleSkill, hasSlot, nextSkillLevel, toggleSlot } from './profileUtils.js'

describe('nextSkillLevel', () => {
  it('roda entre sem nível, básico, intermédio e avançado', () => {
    expect([0, 1, 2, 3].map(nextSkillLevel)).toEqual([1, 2, 3, 0])
  })
})

describe('cycleSkill', () => {
  it('ativa uma competência nova como Básico', () => {
    expect(cycleSkill([], 'React')).toEqual([{ name: 'React', level: 1 }])
  })

  it('sobe o nível e remove depois de Avançado, sem olhar a maiúsculas', () => {
    expect(cycleSkill([{ name: 'React', level: 2 }], 'react')).toEqual([{ name: 'React', level: 3 }])
    expect(cycleSkill([{ name: 'React', level: 3 }], 'React')).toEqual([])
  })
})

describe('addSkill', () => {
  it('junta como Básico e ignora vazios e repetidos', () => {
    const skills = [{ name: 'Java', level: 2 }]

    expect(addSkill(skills, '  Rust ')).toEqual([...skills, { name: 'Rust', level: 1 }])
    expect(addSkill(skills, 'java')).toBe(skills)
    expect(addSkill(skills, '   ')).toBe(skills)
  })
})

describe('buildSkillOptions', () => {
  it('mostra primeiro as ativas e inclui as que não estão no catálogo', () => {
    const options = buildSkillOptions([
      { name: 'docker', level: 2 },
      { name: 'Java', level: 1 },
    ])

    expect(options.slice(0, 2)).toEqual([
      { name: 'Docker', level: 2 },
      { name: 'Java', level: 1 },
    ])
    expect(options.find((option) => option.name === 'React')).toEqual({ name: 'React', level: 0 })
  })
})

describe('toggleSlot', () => {
  it('marca e desmarca uma célula da grelha', () => {
    const marked = toggleSlot([], 'mon', 'morning')

    expect(hasSlot(marked, 'mon', 'morning')).toBe(true)
    expect(toggleSlot(marked, 'mon', 'morning')).toEqual([])
  })
})
