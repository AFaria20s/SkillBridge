import { STATUS_LABELS, formatDate, skillLevelLabel } from './projectUtils.js'
import { Link } from 'react-router-dom'

export function ProjectCard({ project, isOwner, isBusy, onToggleStatus, onDelete }) {
  const isOpen = project.status === 'open'

  return (
    <article className="project-card">
      <header className="project-card-header">
        <h2>
          <Link className="project-title-link" to={`/app/projetos/${project.id}`}>
            {project.title}
          </Link>
        </h2>
        <span className={`project-status project-status--${project.status}`}>
          {STATUS_LABELS[project.status] ?? project.status}
        </span>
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
        <div>
          <dt>Membros</dt>
          <dd>
            {project.members.length}/{project.maxMembers}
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
            className="button-secondary"
            onClick={() => onToggleStatus(project)}
            disabled={isBusy}
          >
            {isOpen ? 'Fechar projeto' : 'Reabrir projeto'}
          </button>
          <button
            type="button"
            className="button-danger"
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
