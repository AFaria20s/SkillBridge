import { useCallback, useState } from 'react'
import { createProject, deleteProject, listProjects, updateProject } from '../api/projects.js'
import Icon from '../components/Icon.jsx'
import { SkeletonList } from '../components/Skeleton.jsx'
import StateMessage from '../components/StateMessage.jsx'
import CreateProjectForm from '../features/projects/CreateProjectForm.jsx'
import ProjectCard from '../features/projects/ProjectCard.jsx'
import ProjectFilters from '../features/projects/ProjectFilters.jsx'
import ProjectSuggestionsModal from '../features/projects/ProjectSuggestionsModal.jsx'
import { describeProjectError } from '../features/projects/projectUtils.js'
import { useApiResource } from '../hooks/useApiResource.js'
import { useAuth } from '../hooks/useAuth.js'
import { isNetworkError } from '../utils/errors.js'
import '../features/projects/projects.css'

const INITIAL_FILTERS = { search: '', skill: '', status: '' }
const PROJECT_DETAILS_HINT_KEY = 'skillbridge.projects-details-hint-seen'

function shouldShowProjectDetailsHint() {
  try {
    return window.localStorage.getItem(PROJECT_DETAILS_HINT_KEY) !== 'true'
  } catch {
    return true
  }
}

function rememberHintDismissed() {
  try {
    window.localStorage.setItem(PROJECT_DETAILS_HINT_KEY, 'true')
  } catch {
    // Sem localStorage, a dica pode voltar a aparecer numa visita futura.
  }
}

function hasActiveFilters(filters) {
  return Boolean(filters.search || filters.skill || filters.status)
}

export function ProjectsPage() {
  const { user, token } = useAuth()
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  // muda para limpar o formulário de filtros a partir do estado vazio
  const [filtersVersion, setFiltersVersion] = useState(0)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [busyProjectId, setBusyProjectId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [showDetailsHint, setShowDetailsHint] = useState(shouldShowProjectDetailsHint)
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)

  const loadProjects = useCallback(
    () => listProjects(token, filters).then((payload) => payload.projects),
    [token, filters],
  )
  const { data: projects, error, isLoading, isRefreshing, reload } = useApiResource(loadProjects, {
    keepPreviousData: true,
  })

  function dismissHint() {
    setShowDetailsHint(false)
    rememberHintDismissed()
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS)
    setFiltersVersion((version) => version + 1)
  }

  async function handleCreate(project) {
    await createProject(token, project)
    setIsFormOpen(false)
    reload()
  }

  async function runProjectAction(project, action) {
    setBusyProjectId(project.id)
    setActionError('')

    try {
      await action()
      reload()
    } catch (actionFailure) {
      setActionError(describeProjectError(actionFailure))
    } finally {
      setBusyProjectId(null)
    }
  }

  function handleToggleStatus(project) {
    const status = project.status === 'open' ? 'closed' : 'open'
    return runProjectAction(project, () => updateProject(token, project.id, { status }))
  }

  function handleDelete(project) {
    const confirmed = window.confirm(
      `Apagar o projeto "${project.title}"? Esta ação não pode ser desfeita.`,
    )

    if (!confirmed) {
      return undefined
    }

    return runProjectAction(project, () => deleteProject(token, project.id))
  }

  function renderList() {
    if (error && !projects) {
      return (
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Não foi possível carregar os projetos"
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
      return <SkeletonList count={4} label="A carregar projetos…" />
    }

    if (projects.length === 0) {
      return hasActiveFilters(filters) ? (
        <StateMessage
          icon="search"
          title="Nada encontrado"
          actions={
            <button type="button" className="button-secondary" onClick={clearFilters}>
              Limpar filtros
            </button>
          }
        >
          Nenhum projeto corresponde à pesquisa. Experimenta outra competência ou remove os filtros.
        </StateMessage>
      ) : (
        <StateMessage
          icon="projects"
          title="Ainda não há projetos"
          actions={
            !isFormOpen ? (
              <button type="button" className="button-primary" onClick={() => setIsFormOpen(true)}>
                <Icon name="plus" size={18} />
                Criar o primeiro
              </button>
            ) : null
          }
        >
          Publica uma ideia e diz que competências procuras. As pessoas certas aparecem a seguir.
        </StateMessage>
      )
    }

    return (
      <>
        {error ? (
          <p className="form-error" role="alert">
            {describeProjectError(error)}
          </p>
        ) : null}
        <section
          className="project-grid"
          aria-label="Lista de projetos"
          aria-busy={isRefreshing ? 'true' : undefined}
        >
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isOwner={project.owner?.id === user.id}
              isBusy={busyProjectId === project.id}
              onToggleStatus={handleToggleStatus}
              onDelete={handleDelete}
            />
          ))}
        </section>
      </>
    )
  }

  return (
    <div className="page projects-page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Projetos</h1>
          <p className="page-subtitle">
            Explora ideias publicadas ou cria um projeto e encontra as pessoas certas.
          </p>
        </div>

        {!isFormOpen ? (
          <div className="projects-header-actions">
            <button type="button" className="button-secondary" onClick={() => setIsSuggestionsOpen(true)}>
              <Icon name="sparkle" size={18} />
              Sugestões
            </button>
            <button type="button" className="button-primary" onClick={() => setIsFormOpen(true)}>
              <Icon name="plus" size={18} />
              Novo projeto
            </button>
          </div>
        ) : null}
      </header>

      {isFormOpen ? (
        <CreateProjectForm onCreate={handleCreate} onCancel={() => setIsFormOpen(false)} />
      ) : null}

      <div className="projects-toolbar">
        <ProjectFilters key={filtersVersion} onApply={setFilters} />

        {showDetailsHint ? (
          <aside className="project-details-hint" aria-label="Dica">
            <Icon name="info" size={18} strokeWidth={1.5} />
            <p>Clica no título de um projeto para ver a descrição completa, a equipa e as vagas.</p>
            <button type="button" className="icon-button" onClick={dismissHint} aria-label="Fechar dica">
              <Icon name="close" size={16} />
            </button>
          </aside>
        ) : null}
      </div>

      {actionError ? (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      ) : null}

      {renderList()}

      {isSuggestionsOpen ? (
        <ProjectSuggestionsModal token={token} onClose={() => setIsSuggestionsOpen(false)} />
      ) : null}
    </div>
  )
}

export default ProjectsPage
