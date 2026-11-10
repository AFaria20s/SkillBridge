import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const currentFile = fileURLToPath(import.meta.url)
const serverDirectory = path.dirname(currentFile)
const clientDistDirectory = path.resolve(serverDirectory, '../../client/dist')

app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.use(express.static(clientDistDirectory))

app.use((request, response, next) => {
  if (request.method === 'GET' && !request.path.startsWith('/api')) {
    return response.sendFile(path.join(clientDistDirectory, 'index.html'))
  }

  return next()
})

export default app