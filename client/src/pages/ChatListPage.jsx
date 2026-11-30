import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listProjects } from '../api/projects.js'
import { describeProjectError } from '../features/projects/projectUtils.js'
import { useAuth } from '../hooks/useAuth.js'
import '../features/chat/chat.css'
import '../features/projects/projects.css'

// lista dos projetos de que o utilizador é membro, cada um com o seu chat
export function ChatListPage() {
  const { user, token, signOut } = useAuth()
  const [projects, setProjects] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    listProjects(token)
      .then((payload) => {
        if (cancelled) {
          return
        }

        // o chat só está disponível para os membros do projeto
        const myProjects = payload.projects.filter((project) =>
          project.members.some((member) => member.id === user.id),
        )
        setProjects(myProjects)
      })
      .catch((requestError) => {
        if (cancelled) {
          return
        }

        if (requestError.status === 401) {
          signOut()
          return
        }

        setError(describeProjectError(requestError))
      })

    return () => {
      cancelled = true
    }
  }, [token, user.id, signOut])

  if (error) {
    return (
      <div className="chat-page">
        <div className="projects-empty" role="alert">
          <p>{error}</p>
        </div>
      </div>
    )
  }

  if (!projects) {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <span>A carregar os teus chats…</span>
      </div>
    )
  }

  return (
    <div className="chat-page">
      <header>
        <h1>Chat</h1>
        <p className="projects-subtitle">Fala com a equipa de cada projeto em que participas.</p>
      </header>

      {projects.length > 0 ? (
        <ul className="chat-project-list">
          {projects.map((project) => (
            <li key={project.id}>
              <Link to={`/app/chat/${project.id}`} className="chat-project-link">
                <strong>{project.title}</strong>
                <span>{project.members.length} membros</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="projects-empty">
          <p>Ainda não fazes parte de nenhum projeto.</p>
          <Link to="/app/projetos" className="button-secondary">Ver projetos</Link>
        </div>
      )}
    </div>
  )
}

export default ChatListPage
