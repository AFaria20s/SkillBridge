import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProject } from '../api/projects.js'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icon.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import StateMessage from '../components/StateMessage.jsx'
import ProjectJoinActions from '../features/projects/ProjectJoinActions.jsx'
import {
  STATUS_LABELS,
  describeProjectError,
  formatDate,
  skillLevelLabel,
} from '../features/projects/projectUtils.js'
import { useApiResource } from '../hooks/useApiResource.js'
import { useAuth } from '../hooks/useAuth.js'
import { isNetworkError } from '../utils/errors.js'
import { pluralize } from '../utils/format.js'
import '../features/projects/projects.css'

function MemberCard({ member, isOwner, isSelf }) {
  const skills = Array.isArray(member.skills) ? member.skills : []

  return (
    <li className="project-member">
      <Avatar name={member.name} />
      <div className="project-member-body">
        <p className="project-member-name">
          {member.name}
          {isOwner ? <span className="pill pill--brand">Dono</span> : null}
          {isSelf && !isOwner ? <span className="pill">Tu</span> : null}
        </p>
        <p className="project-member-course">{member.course || 'Curso não indicado'}</p>
        {skills.length > 0 ? (
          <p className="project-member-skills">{skills.map((skill) => skill.name).join(' · ')}</p>
        ) : null}
      </div>
      <Link
        to={isSelf ? '/app/perfil' : `/app/utilizadores/${member.id}`}
        className="button-ghost button--sm"
        aria-label={`Ver perfil de ${member.name}`}
      >
        Ver perfil
      </Link>
    </li>
  )
}

function DetailsSkeleton() {
  return (
    <div className="page project-details-page" role="status" aria-live="polite">
      <span className="sr-only">A carregar o projeto…</span>
      <Skeleton width={140} />
      <div className="project-detail-hero" aria-hidden="true">
        <div className="skeleton-stack">
          <Skeleton width={70} height={12} />
          <Skeleton width="min(420px, 80%)" height={36} />
          <Skeleton width={200} />
        </div>
      </div>
      <div className="skeleton-stack" aria-hidden="true">
        <Skeleton width="90%" />
        <Skeleton width="80%" />
        <Skeleton width="60%" />
      </div>
    </div>
  )
}

const backLink = (
  <Link to="/app/projetos" className="back-link">
    <Icon name="arrowLeft" size={16} />
    Todos os projetos
  </Link>
)

export function ProjectDetailsPage() {
  const { projectId } = useParams()
  const { user, token } = useAuth()

  const loadProject = useCallback(
    () => getProject(token, projectId).then((payload) => payload.project),
    [token, projectId],
  )
  const { data: project, error, isLoading, reload, setData } = useApiResource(loadProject)

  if (error) {
    return (
      <div className="page page--narrow project-details-page">
        {backLink}
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Não foi possível abrir este projeto"
          actions={
            <button type="button" className="button-secondary" onClick={reload}>
              <Icon name="refresh" size={18} />
              Tentar novamente
            </button>
          }
        >
          {describeProjectError(error)}
        </StateMessage>
      </div>
    )
  }

  if (isLoading || !project) {
    return <DetailsSkeleton />
  }

  const members = Array.isArray(project.members) ? project.members : []
  const memberCount = members.length
  const freeSpots = Math.max(0, project.maxMembers - memberCount)
  const progress = Math.min(100, (memberCount / project.maxMembers) * 100)
  const isMember = members.some((member) => member.id === user.id)
  const isOpen = project.status === 'open'

  return (
    <div className="page project-details-page">
      {backLink}

      <header className="project-detail-hero">
        <p className="eyebrow">Projeto</p>
        <h1>{project.title}</h1>
        <div className="project-detail-byline">
          <span className={`pill pill--dot${isOpen ? ' pill--brand' : ''}`}>
            {STATUS_LABELS[project.status] ?? project.status}
          </span>
          <span>
            Publicado por <strong>{project.owner?.name ?? 'Utilizador removido'}</strong> a{' '}
            {formatDate(project.createdAt)}
          </span>
        </div>
      </header>

      <div className="project-detail-layout">
        <div className="project-detail-main">
          <section className="project-detail-section">
            <h2 className="section-title">Sobre o projeto</h2>
            <p className="project-detail-description">{project.description}</p>
          </section>

          <section className="project-detail-section">
            <h2 className="section-title">Competências procuradas</h2>
            {project.requiredSkills.length > 0 ? (
              <ul className="project-detail-skills">
                {project.requiredSkills.map((skill) => (
                  <li key={skill.name}>
                    <span>{skill.name}</span>
                    <span className="level-meter" aria-label={`Nível ${skill.level}, ${skillLevelLabel(skill.level)}`}>
                      {[1, 2, 3].map((step) => (
                        <span key={step} className={step <= skill.level ? 'is-on' : ''} />
                      ))}
                      <small aria-hidden="true">{skillLevelLabel(skill.level)}</small>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Este projeto não indicou competências específicas.</p>
            )}
          </section>

          <section className="project-detail-section">
            <div className="project-detail-section-heading">
              <h2 className="section-title">Equipa</h2>
              <span className="muted">{pluralize(memberCount, 'pessoa', 'pessoas')}</span>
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
              <p className="muted">Ainda não há participantes neste projeto.</p>
            )}
          </section>
        </div>

        <aside className="card project-detail-summary" aria-label="Resumo do projeto">
          <div className="project-capacity">
            <div className="project-summary-label">
              <span>Vagas</span>
              <strong>
                {memberCount}/{project.maxMembers}
              </strong>
            </div>
            <div className="capacity-bar capacity-bar--lg" aria-hidden="true">
              <span style={{ width: `${progress}%` }} />
            </div>
            <p className="muted">
              {freeSpots > 0 ? `${pluralize(freeSpots, 'vaga disponível', 'vagas disponíveis')}` : 'Equipa completa'}
            </p>
          </div>

          {!isOpen ? (
            <p className="project-closed-notice">Este projeto está fechado a novos participantes.</p>
          ) : null}

          <ProjectJoinActions project={project} isMember={isMember} onProjectChange={setData} />

          {/* só os membros podem abrir o chat da equipa */}
          {isMember ? (
            <Link to={`/app/chat/${project.id}`} className="button-link">
              <Icon name="chat" size={18} />
              Abrir chat da equipa
            </Link>
          ) : null}
        </aside>
      </div>
    </div>
  )
}

export default ProjectDetailsPage
