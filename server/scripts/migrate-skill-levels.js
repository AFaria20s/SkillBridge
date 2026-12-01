import mongoose from 'mongoose'
import { pathToFileURL } from 'node:url'

// converte os níveis antigos (1–5) para a escala do protótipo (1–3):
// 1–2 → 1 Básico · 3 → 2 Intermédio · 4–5 → 3 Avançado
const MIGRATION_NAME = 'skill-levels-1-3'

function convertedSkills(field) {
  return {
    $map: {
      input: { $ifNull: ['$' + field, []] },
      as: 'skill',
      in: {
        $mergeObjects: [
          '$$skill',
          {
            level: {
              $switch: {
                branches: [
                  { case: { $lte: ['$$skill.level', 2] }, then: 1 },
                  { case: { $eq: ['$$skill.level', 3] }, then: 2 },
                ],
                default: 3,
              },
            },
          },
        ],
      },
    },
  }
}

export async function migrateSkillLevels(connection = mongoose.connection) {
  const migrations = connection.collection('migrations')

  if (await migrations.findOne({ name: MIGRATION_NAME })) {
    return { alreadyApplied: true, users: 0, projects: 0 }
  }

  const users = await connection
    .collection('users')
    .updateMany({ 'skills.0': { $exists: true } }, [{ $set: { skills: convertedSkills('skills') } }])
  const projects = await connection
    .collection('projects')
    .updateMany({ 'requiredSkills.0': { $exists: true } }, [
      { $set: { requiredSkills: convertedSkills('requiredSkills') } },
    ])

  // a conversão não pode correr duas vezes (3 passaria a 2), por isso fica registada
  await migrations.insertOne({ name: MIGRATION_NAME, appliedAt: new Date() })

  return { alreadyApplied: false, users: users.modifiedCount, projects: projects.modifiedCount }
}

async function main() {
  await import('dotenv/config')
  const { connectToDatabase } = await import('../src/config/database.js')

  try {
    await connectToDatabase()
    const result = await migrateSkillLevels()

    if (result.alreadyApplied) {
      console.log('A migração dos níveis de competência já tinha sido aplicada. Nada foi alterado.')
    } else {
      console.log(`Níveis convertidos para 1–3: ${result.users} utilizadores, ${result.projects} projetos.`)
    }
  } catch (error) {
    console.error('Falha na migração dos níveis de competência', error)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
