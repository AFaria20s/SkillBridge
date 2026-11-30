import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteProject, listProjects, updateProject, createProject } from '../api/projects.js'
import { useAuth } from '../hooks/useAuth.js'
import CreateProjectForm from '../features/projects/CreateProjectForm.jsx'
import ProjectCard from '../features/projects/ProjectCard.jsx'
import ProjectFilters from '../features/projects/ProjectFilters.jsx'
import { describeProjectError } from '../features/projects/projectUtils.js'
import '../features/auth/auth.css'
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

export function ProjectsPage() {
  const { user, token, signOut } = useAuth()
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [reloadCount, setReloadCount] = useState(0)
  const [result, setResult] = useState({ requestKey: null, projects: [], error: '' })
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [busyProjectId, setBusyProjectId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [showDetailsHint, setShowDetailsHint] = useState(shouldShowProjectDetailsHint)

  // Each combination of filters + reload gets a key; while the stored result
  // belongs to another key, the list is still loading.
  const requestKey = `${JSON.stringify(filters)}#${reloadCount}`
  const isLoading = result.requestKey !== requestKey
  const isFirstLoad = result.requestKey === null

  useEffect(() => {
    let cancelled = false

    listProjects(token, filters)
      .then((payload) => {
        if (!cancelled) {
          setResult({ requestKey, projects: payload.projects, error: '' })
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

        setResult({ requestKey, projects: [], error: describeProjectError(error) })
      })

    return () => {
      cancelled = true
    }
  }, [token, filters, requestKey, signOut])

  useEffect(() => {
    if (!showDetailsHint) {
      return
    }

    try {
      window.localStorage.setItem(PROJECT_DETAILS_HINT_KEY, 'true')
    } catch {
      // Sem localStorage, a dica pode voltar a aparecer numa visita futura.
    }
  }, [showDetailsHint])

  function reload() {
    setReloadCount((count) => count + 1)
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
    } catch (error) {
      setActionError(describeProjectError(error))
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

  return (
    <div className="projects-page">
      <header className="projects-header">
        <div>
          <Link to="/app" className="back-link">
            ← Início
          </Link>
          <h1>Projetos</h1>
          <p className="projects-subtitle">
            Explora ideias publicadas ou cria um projeto e encontra as pessoas certas.
          </p>
        </div>

        {!isFormOpen ? (
          <button type="button" className="button-primary" onClick={() => setIsFormOpen(true)}>
            Novo projeto
          </button>
        ) : null}
      </header>

      {isFormOpen ? (
        <CreateProjectForm onCreate={handleCreate} onCancel={() => setIsFormOpen(false)} />
      ) : null}

      <ProjectFilters onApply={setFilters} />

      {showDetailsHint ? (
        <aside className="project-details-hint" aria-label="Dica para ver projetos">
          <span className="project-details-hint-icon" aria-hidden="true">i</span>
          <p><strong>Dica:</strong> para ver todos os detalhes, basta clicar no título de um projeto.</p>
          <button type="button" onClick={() => setShowDetailsHint(false)} aria-label="Fechar dica">
            ×
          </button>
        </aside>
      ) : null}

      {actionError ? (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      ) : null}

      {result.error ? (
        <div className="projects-empty" role="alert">
          <p>{result.error}</p>
          <button type="button" className="button-secondary" onClick={reload}>
            Tentar novamente
          </button>
        </div>
      ) : null}

      {isFirstLoad ? (
        <div className="loading-screen" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span>A carregar projetos…</span>
        </div>
      ) : null}

      {!isFirstLoad && !result.error && result.projects.length === 0 ? (
        <div className="projects-empty">
          <p>Não há projetos que correspondam à pesquisa.</p>
        </div>
      ) : null}

      {!isFirstLoad && result.projects.length > 0 ? (
        <section
          className="project-grid"
          aria-label="Lista de projetos"
          aria-busy={isLoading ? 'true' : undefined}
        >
          {result.projects.map((project) => (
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
      ) : null}
    </div>
  )
}

export default ProjectsPage
