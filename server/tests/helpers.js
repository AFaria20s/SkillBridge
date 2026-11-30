import request from 'supertest'
import app from '../src/app.js'

// regista um utilizador pela API e devolve o id, o nome e o token
export async function registerUser(name) {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@teste.pt`, password: 'password123' })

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
