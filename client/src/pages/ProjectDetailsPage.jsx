import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProject } from '../api/projects.js'
import LoadingScreen from '../components/LoadingScreen.jsx'
import {
  STATUS_LABELS,
  describeProjectError,
  formatDate,
  skillLevelLabel,
} from '../features/projects/projectUtils.js'
import { useAuth } from '../hooks/useAuth.js'
import '../features/projects/projects.css'

function getInitials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}


function MemberCard({ member, isOwner, isSelf }) {
  const skills = Array.isArray(member.skills) ? member.skills : []

  return (
    <li className="project-member">
      <span className="project-member-avatar" aria-hidden="true">{getInitials(member.name)}</span>
      <div>
        <p className="project-member-name">
          {member.name}
          {isOwner ? <span>Dono do projeto</span> : null}
        </p>
        <p className="project-member-course">{member.course || 'Curso não indicado'}</p>
        {skills.length > 0 ? (
          <p className="project-member-skills">{skills.map((skill) => skill.name).join(' · ')}</p>
        ) : null}
      </div>
      <Link
        to={isSelf ? '/app/perfil' : `/app/utilizadores/${member.id}`}
        className="project-member-link"
        aria-label={`Ver perfil de ${member.name}`}
      >
        Ver perfil
      </Link>
    </li>
  )
}

export function ProjectDetailsPage() {
  const { projectId } = useParams()
  const { user, token, signOut } = useAuth()
  const [state, setState] = useState({ loading: true, project: null, error: '' })

  useEffect(() => {
    let cancelled = false

    getProject(token, projectId)
      .then((payload) => {
        if (!cancelled) {
          setState({ loading: false, project: payload.project, error: '' })
        }
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        if (error.status === 401) {
          signOut()
          return
        }

        setState({ loading: false, project: null, error: describeProjectError(error) })
      })

    return () => {
      cancelled = true
    }
  }, [projectId, signOut, token])

  if (state.loading) {
    return <LoadingScreen />
  }

  if (state.error || !state.project) {
    return (
      <main className="project-details-page project-details-page--empty">
        <div className="projects-empty" role="alert">
          <p>{state.error || 'Não foi possível encontrar este projeto.'}</p>
          <Link to="/app/projetos" className="button-secondary">Voltar aos projetos</Link>
        </div>
      </main>
    )
  }

  const { project } = state
  const members = Array.isArray(project.members) ? project.members : []
  const memberCount = members.length
  const progress = Math.min(100, (memberCount / project.maxMembers) * 100)
  const isMember = members.some((member) => member.id === user.id)

  return (
    <main className="project-details-page">
      <Link to="/app/projetos" className="project-back-link">← Todos os projetos</Link>

      <header className="project-detail-hero">
        <div>
          <p className="project-detail-eyebrow">Projeto</p>
          <h1>{project.title}</h1>
          <p className="project-detail-owner">Publicado por <strong>{project.owner?.name ?? 'Utilizador removido'}</strong></p>
        </div>
        <span className={`project-status project-status--${project.status}`}>
          {STATUS_LABELS[project.status] ?? project.status}
        </span>
      </header>

      <div className="project-detail-layout">
        <div className="project-detail-main">
          <section className="project-detail-section">
            <h2>Sobre o projeto</h2>
            <p className="project-detail-description">{project.description}</p>
          </section>

          <section className="project-detail-section">
            <h2>Competências procuradas</h2>
            {project.requiredSkills.length > 0 ? (
              <ul className="project-detail-skills">
                {project.requiredSkills.map((skill) => (
                  <li key={skill.name}>
                    <span>{skill.name}</span>
                    <small>Nível {skill.level} · {skillLevelLabel(skill.level)}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="project-detail-muted">Este projeto não indicou competências específicas.</p>
            )}
          </section>

          <section className="project-detail-section">
            <div className="project-detail-section-heading">
              <h2>Pessoas no projeto</h2>
              <span>{memberCount} {memberCount === 1 ? 'pessoa' : 'pessoas'}</span>
            </div>
            {members.length > 0 ? (
              <ul className="project-member-list">
                {members.map((member) => (
                  <MemberCard
                    key={member.id}
                    member={member}
                    isOwner={member.id === project.owner?.id}
                    isSelf={member.id === user.id}
                  />
                ))}
              </ul>
            ) : (
              <p className="project-detail-muted">Ainda não há participantes neste projeto.</p>
            )}
          </section>
        </div>

        <aside className="project-detail-summary" aria-label="Resumo do projeto">
          <div className="project-capacity">
            <div className="project-summary-label"><span>Participantes</span><strong>{memberCount}/{project.maxMembers}</strong></div>
            <div className="project-capacity-bar" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
            <p>{project.maxMembers - memberCount > 0 ? `${project.maxMembers - memberCount} vagas disponíveis` : 'Projeto completo'}</p>
          </div>
          <dl className="project-summary-list">
            <div><dt>Estado</dt><dd>{STATUS_LABELS[project.status] ?? project.status}</dd></div>
            <div><dt>Criado em</dt><dd>{formatDate(project.createdAt)}</dd></div>
            <div><dt>Publicado por</dt><dd>{project.owner?.name ?? '—'}</dd></div>
          </dl>
          {project.status === 'closed' ? <p className="project-closed-notice">Este projeto está fechado a novos participantes.</p> : null}
          {/* só os membros podem abrir o chat da equipa */}
          {isMember ? <Link to={`/app/chat/${project.id}`} className="button-link">Abrir chat</Link> : null}
        </aside>
      </div>
    </main>
  )
}

export default ProjectDetailsPage
