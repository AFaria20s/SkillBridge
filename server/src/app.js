import express from 'express'
import helmet from 'helmet'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Router } from 'express'
import { authRouter } from './routes/auth.js'
import { invitationsRouter } from './routes/invitations.js'
import { notificationsRouter } from './routes/notifications.js'
import { projectsRouter } from './routes/projects.js'
import { messagesRouter } from './routes/messages.js'
import { matchingRouter } from './routes/matching.js'
import { usersRouter } from './routes/users.js'

const app = express()
const currentFile = fileURLToPath(import.meta.url)
const serverDirectory = path.dirname(currentFile)
const clientDistDirectory = path.resolve(serverDirectory, '../../client/dist')

// número de proxies à frente do servidor (o Render tem um). Sem isto, o rate limit
// veria o IP do proxy em vez do IP de quem fez o pedido e bloquearia toda a gente.
// TRUST_PROXY=false desliga; nunca usar "true" (deixava qualquer um falsificar o IP).
function trustProxySetting(value = process.env.TRUST_PROXY ?? '1') {
  if (value === 'false' || value === '0') {
    return false
  }

  const hops = Number(value)
  return Number.isInteger(hops) && hops > 0 ? hops : value
}

app.set('trust proxy', trustProxySetting())

// cabeçalhos de segurança; a app só carrega recursos do próprio domínio
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // o Render já serve tudo por HTTPS; em http://localhost isto partia os ficheiros
        upgradeInsecureRequests: null,
      },
    },
  }),
)

app.use(express.json())

app.use((request, response, next) => {
  const allowedOrigin = process.env.CLIENT_ORIGIN

  if (allowedOrigin && request.headers.origin === allowedOrigin) {
    response.setHeader('Access-Control-Allow-Origin', allowedOrigin)
    response.setHeader('Vary', 'Origin')
  }

  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')

  if (request.method === 'OPTIONS') {
    return response.sendStatus(204)
  }

  return next()
})

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.use('/api/auth', authRouter(Router()))
app.use('/api/invitations', invitationsRouter(Router()))
app.use('/api/notifications', notificationsRouter(Router()))
app.use('/api/projects', projectsRouter(Router()))
app.use('/api/projects/:projectId/messages', messagesRouter(Router({ mergeParams: true })))
app.use('/api/matching', matchingRouter(Router()))
app.use('/api/users', usersRouter(Router()))

app.use(express.static(clientDistDirectory))

app.use((request, response, next) => {
  if (request.method === 'GET' && !request.path.startsWith('/api')) {
    return response.sendFile(path.join(clientDistDirectory, 'index.html'))
  }

  return next()
})

app.use((error, _request, response, _next) => {
  console.error(error)
  response.status(500).json({ error: 'Internal server error' })
})

export default app