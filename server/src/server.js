import 'dotenv/config'
import http from 'node:http'
import { Server } from 'socket.io'
import app from './app.js'
import { connectToDatabase } from './config/database.js'
import { registerChatSocket } from './sockets/chat.js'

const port = process.env.PORT || 3000

try {
  await connectToDatabase()

  // o Express e o Socket.IO partilham o mesmo servidor HTTP
  const httpServer = http.createServer(app)
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_ORIGIN },
  })

  registerChatSocket(io)

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`)
  })
} catch (error) {
  console.error('Unable to start server', error)
  process.exitCode = 1
}
