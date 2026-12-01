import mongoose from 'mongoose'
import { describe, expect, it } from 'vitest'
import { migrateSkillLevels } from '../scripts/migrate-skill-levels.js'

const oldSkills = [1, 2, 3, 4, 5].map((level) => ({ name: `Skill ${level}`, level }))

describe('migrateSkillLevels', () => {
  it('converte 1–5 para 1–3 em utilizadores e projetos, e só corre uma vez', async () => {
    const users = mongoose.connection.collection('users')
    const projects = mongoose.connection.collection('projects')
    await users.insertMany([
      { name: 'Ana', email: 'ana@teste.pt', skills: oldSkills },
      { name: 'Bruno', email: 'bruno@teste.pt', skills: [] },
    ])
    await projects.insertOne({ title: 'Projeto', requiredSkills: oldSkills })

    const result = await migrateSkillLevels()

    expect(result).toEqual({ alreadyApplied: false, users: 1, projects: 1 })
    const ana = await users.findOne({ name: 'Ana' })
    const project = await projects.findOne({ title: 'Projeto' })
    expect(ana.skills.map((skill) => skill.level)).toEqual([1, 1, 2, 3, 3])
    expect(ana.skills[0].name).toBe('Skill 1')
    expect(project.requiredSkills.map((skill) => skill.level)).toEqual([1, 1, 2, 3, 3])

    const secondRun = await migrateSkillLevels()

    expect(secondRun.alreadyApplied).toBe(true)
    expect((await users.findOne({ name: 'Ana' })).skills.map((skill) => skill.level)).toEqual([1, 1, 2, 3, 3])
  })
})
