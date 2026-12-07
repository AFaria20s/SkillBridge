import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import { afterAll, afterEach, beforeAll } from 'vitest'

process.env.JWT_SECRET = 'segredo-dos-testes'
// os testes registam muitos utilizadores seguidos; o rate-limit.test.js volta a ligar os limites
process.env.RATE_LIMIT_DISABLED = 'true'

let databaseServer = null

// arranca um MongoDB em memória só para este ficheiro de testes
beforeAll(async () => {
  databaseServer = await MongoMemoryServer.create()
  await mongoose.connect(databaseServer.getUri())
})

// cada teste começa com a base de dados vazia
afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections)

  for (const collection of collections) {
    await collection.deleteMany({})
  }
})

afterAll(async () => {
  await mongoose.disconnect()
  await databaseServer.stop()
})
