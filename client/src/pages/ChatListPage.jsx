import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { listProjects } from '../api/projects.js'
import Icon from '../components/Icon.jsx'
import { SkeletonList } from '../components/Skeleton.jsx'
import StateMessage from '../components/StateMessage.jsx'
import { describeProjectError } from '../features/projects/projectUtils.js'
import { useApiResource } from '../hooks/useApiResource.js'
import { useAuth } from '../hooks/useAuth.js'
import { isNetworkError } from '../utils/errors.js'
import { pluralize } from '../utils/format.js'
import '../features/chat/chat.css'

// lista dos projetos de que o utilizador é membro, cada um com o seu chat
export function ChatListPage() {
  const { user, token } = useAuth()

  const loadMyProjects = useCallback(
    () =>
      listProjects(token).then((payload) =>
        // o chat só está disponível para os membros do projeto
        payload.projects.filter((project) => project.members.some((member) => member.id === user.id)),
      ),
    [token, user.id],
  )
  const { data: projects, error, isLoading, reload } = useApiResource(loadMyProjects)

  function renderContent() {
    if (error) {
      return (
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Não foi possível carregar os chats"
          actions={
            <button type="button" className="button-secondary" onClick={reload}>
              <Icon name="refresh" size={18} />
              Tentar novamente
            </button>
          }
        >
          {describeProjectError(error)}
        </StateMessage>
      )
    }

    if (isLoading) {
      return <SkeletonList count={3} variant="row" label="A carregar os teus chats…" />
    }

    if (projects.length === 0) {
      return (
        <StateMessage
          icon="chat"
          title="Ainda não estás em nenhuma equipa"
          actions={
            <Link to="/app/projetos" className="button-primary">
              Explorar projetos
            </Link>
          }
        >
          Cada projeto tem um chat só para a equipa. Entra num projeto para começar a conversar.
        </StateMessage>
      )
    }

    return (
      <ul className="chat-project-list">
        {projects.map((project) => (
          <li key={project.id}>
            <Link to={`/app/chat/${project.id}`} className="chat-project-link">
              <span className="chat-project-avatar" aria-hidden="true">
                {project.title.slice(0, 1).toUpperCase()}
              </span>
              <span className="chat-project-text">
                <strong>{project.title}</strong>
                <span>{pluralize(project.members.length, 'membro', 'membros')}</span>
              </span>
              <Icon name="arrowRight" size={18} strokeWidth={1.5} />
            </Link>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="page page--narrow">
      <header className="page-header">
        <div>
          <h1 className="page-title">Chat</h1>
          <p className="page-subtitle">Fala com a equipa de cada projeto em que participas.</p>
        </div>
      </header>

      {renderContent()}
    </div>
  )
}

export default ChatListPage
