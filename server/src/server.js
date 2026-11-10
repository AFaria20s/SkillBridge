import 'dotenv/config'
import app from './app.js'
import { connectToDatabase } from './config/database.js'

const port = process.env.PORT || 3000

try {
  await connectToDatabase()
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`)
  })
} catch (error) {
  console.error('Unable to start server', error)
  process.exitCode = 1
}