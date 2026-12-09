import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { listInvitations } from '../api/invitations.js'
import { listProjects } from '../api/projects.js'
import Icon from '../components/Icon.jsx'
import { SkeletonList } from '../components/Skeleton.jsx'
import StateMessage from '../components/StateMessage.jsx'
import { describeProjectError } from '../features/projects/projectUtils.js'
import { useApiResource } from '../hooks/useApiResource.js'
import { useAuth } from '../hooks/useAuth.js'
import { isNetworkError } from '../utils/errors.js'
import { pluralize } from '../utils/format.js'

const OPEN_PROJECTS_SHOWN = 3

function greeting() {
  const hour = new Date().getHours()

  if (hour < 12) {
    return 'Bom dia'
  }

  if (hour < 20) {
    return 'Boa tarde'
  }

  return 'Boa noite'
}

// o que falta no perfil para as equipas te encontrarem
function missingProfileParts(user) {
  const missing = []

  if (!user.skills?.length) {
    missing.push('competências')
  }

  if (!user.availability?.length) {
    missing.push('disponibilidade')
  }

  if (!user.course) {
    missing.push('curso')
  }

  return missing
}

// página inicial: o que precisa de atenção agora e os projetos da pessoa
export function HomePage() {
  const { user, token } = useAuth()
  const firstName = user.name.split(/\s+/)[0]
  const missing = missingProfileParts(user)

  const loadSummary = useCallback(
    () =>
      Promise.all([listProjects(token), listInvitations(token)]).then(([projectsPayload, invitationsPayload]) => {
        const projects = projectsPayload.projects
        const mine = projects.filter((project) => project.members.some((member) => member.id === user.id))
        const open = projects.filter(
          (project) =>
            project.status === 'open' &&
            project.members.length < project.maxMembers &&
            !mine.includes(project),
        )

        return {
          mine,
          open: open.slice(0, OPEN_PROJECTS_SHOWN),
          pendingInvitations: invitationsPayload.received.length + invitationsPayload.pendingApproval.length,
        }
      }),
    [token, user.id],
  )
  const { data, error, isLoading, reload } = useApiResource(loadSummary)

  return (
    <div className="page home-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{greeting()}</p>
          <h1 className="page-title">Olá, {firstName}</h1>
        </div>
      </header>

      {missing.length > 0 ? (
        <Link to="/app/perfil" className="home-nudge">
          <Icon name="sparkle" strokeWidth={1.5} />
          <span>
            <strong>Completa o teu perfil.</strong> Falta indicar {missing.join(', ')}. Assim as
            equipas sabem o que fazes e quando estás livre.
          </span>
          <Icon name="arrowRight" size={18} />
        </Link>
      ) : null}

      {data?.pendingInvitations > 0 ? (
        <Link to="/app/notificacoes" className="home-nudge home-nudge--brand">
          <Icon name="bell" strokeWidth={1.5} />
          <span>
            <strong>{pluralize(data.pendingInvitations, 'convite', 'convites')}</strong> à espera da
            tua resposta.
          </span>
          <Icon name="arrowRight" size={18} />
        </Link>
      ) : null}

      {error ? (
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Não foi possível carregar o resumo"
          actions={
            <button type="button" className="button-secondary" onClick={reload}>
              Tentar novamente
            </button>
          }
        >
          {describeProjectError(error)}
        </StateMessage>
      ) : null}

      {isLoading ? <SkeletonList count={2} variant="row" label="A carregar o resumo…" /> : null}

      {data ? (
        <div className="home-columns">
          <section className="home-section" aria-labelledby="home-mine-title">
            <div className="home-section-heading">
              <h2 id="home-mine-title" className="section-title">
                Os teus projetos
              </h2>
              <Link to="/app/projetos" className="home-section-link">
                Ver todos
              </Link>
            </div>

            {data.mine.length > 0 ? (
              <ul className="home-list">
                {data.mine.map((project) => (
                  <li key={project.id}>
                    <Link to={`/app/projetos/${project.id}`} className="home-list-main">
                      <strong>{project.title}</strong>
                      <span>
                        {project.owner?.id === user.id ? 'Criado por ti' : `De ${project.owner?.name ?? '—'}`} ·{' '}
                        {project.members.length}/{project.maxMembers} membros
                      </span>
                    </Link>
                    <Link
                      to={`/app/chat/${project.id}`}
                      className="icon-button"
                      aria-label={`Abrir o chat de ${project.title}`}
                    >
                      <Icon name="chat" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <StateMessage
                icon="projects"
                title="Ainda não estás em nenhum projeto"
                actions={
                  <Link to="/app/projetos" className="button-primary">
                    Explorar projetos
                  </Link>
                }
              >
                Cria o teu próprio projeto ou junta-te a um que precise do que sabes fazer.
              </StateMessage>
            )}
          </section>

          <section className="home-section" aria-labelledby="home-open-title">
            <div className="home-section-heading">
              <h2 id="home-open-title" className="section-title">
                Com vagas abertas
              </h2>
            </div>

            {data.open.length > 0 ? (
              <ul className="home-list">
                {data.open.map((project) => (
                  <li key={project.id}>
                    <Link to={`/app/projetos/${project.id}`} className="home-list-main">
                      <strong>{project.title}</strong>
                      <span>
                        {pluralize(project.maxMembers - project.members.length, 'vaga', 'vagas')}
                        {project.requiredSkills.length > 0
                          ? ` · ${project.requiredSkills.map((skill) => skill.name).slice(0, 3).join(', ')}`
                          : ''}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Não há outros projetos com vagas neste momento.</p>
            )}
          </section>
        </div>
      ) : null}
    </div>
  )
}

export default HomePage
