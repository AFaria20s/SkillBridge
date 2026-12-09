import { Link } from 'react-router-dom'
import { STATUS_LABELS, formatDate, skillLevelLabel } from './projectUtils.js'

export function ProjectCard({ project, compatibility = project.compatibility, isOwner, isBusy, onToggleStatus, onDelete }) {
  const isOpen = project.status === 'open'
  const memberCount = project.members.length
  const fill = Math.min(100, (memberCount / project.maxMembers) * 100)
  const compatibilityScore = compatibility?.score
  const compatibilityTone =
    compatibilityScore >= 75 ? 'high' : compatibilityScore >= 40 ? 'medium' : 'low'

  return (
    <article className={`card project-card${isOpen ? '' : ' project-card--closed'}`}>
      <header className="project-card-header">
        <h2>
          <Link className="project-title-link" to={`/app/projetos/${project.id}`}>
            {project.title}
          </Link>
        </h2>
        <div className="project-card-badges">
          {Number.isFinite(compatibilityScore) ? (
            <span
              className={`project-compatibility project-compatibility--${compatibilityTone}`}
              title="Compatibilidade com o teu perfil"
              aria-label={`${compatibilityScore}% de compatibilidade com o teu perfil`}
            >
              {compatibilityScore}%
            </span>
          ) : null}
          <span className={`pill pill--dot${isOpen ? ' pill--brand' : ''}`}>
            {STATUS_LABELS[project.status] ?? project.status}
          </span>
        </div>
      </header>

      <p className="project-description">{project.description}</p>

      {project.requiredSkills.length > 0 ? (
        <ul className="skill-list" aria-label="Competências procuradas">
          {project.requiredSkills.map((skill) => (
            <li key={skill.name} className="skill-chip">
              {skill.name}
              <span className="skill-level" aria-label={`nível ${skillLevelLabel(skill.level)}`}>
                {skill.level}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="project-meta">
        <div className="project-meta-capacity">
          <dt>Membros</dt>
          <dd>
            <span>
              {memberCount}/{project.maxMembers}
            </span>
            <span className="capacity-bar" aria-hidden="true">
              <span style={{ width: `${fill}%` }} />
            </span>
          </dd>
        </div>
        <div>
          <dt>Criado por</dt>
          <dd>{isOwner ? 'Ti' : project.owner?.name ?? '—'}</dd>
        </div>
        <div>
          <dt>Data</dt>
          <dd>{formatDate(project.createdAt)}</dd>
        </div>
      </dl>

      {isOwner ? (
        <div className="project-actions">
          <button
            type="button"
            className="button-secondary button--sm"
            onClick={() => onToggleStatus(project)}
            disabled={isBusy}
          >
            {isOpen ? 'Fechar projeto' : 'Reabrir projeto'}
          </button>
          <button
            type="button"
            className="button-ghost button--sm project-delete"
            onClick={() => onDelete(project)}
            disabled={isBusy}
          >
            Apagar
          </button>
        </div>
      ) : null}
    </article>
  )
}

export default ProjectCard
