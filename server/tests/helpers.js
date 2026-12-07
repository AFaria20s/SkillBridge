import request from 'supertest'
import app from '../src/app.js'
import User from '../src/models/User.js'

// regista um utilizador pela API, confirma-lhe o email e entra;
// devolve o id, o nome e o token de sessão
export async function registerUser(name) {
  const email = `${name.toLowerCase()}@teste.pt`
  const password = 'password123'

  await request(app).post('/api/auth/register').send({ name, email, password })
  await User.updateOne({ email }, { emailVerified: true })

  const response = await request(app).post('/api/auth/login').send({ email, password })

  return { id: response.body.user.id, name, token: response.body.token }
}

// cria um projeto em nome do utilizador e devolve-o
export async function createProject(owner, data = {}) {
  const response = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${owner.token}`)
    .send({ title: 'Projeto de teste', description: 'Descrição do projeto', ...data })

  return response.body.project
}
