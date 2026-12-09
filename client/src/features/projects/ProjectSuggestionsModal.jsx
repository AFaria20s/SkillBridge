import { useCallback, useEffect, useRef } from 'react'
import { listProjectSuggestions } from '../../api/matching.js'
import Icon from '../../components/Icon.jsx'
import { SkeletonList } from '../../components/Skeleton.jsx'
import StateMessage from '../../components/StateMessage.jsx'
import { useApiResource } from '../../hooks/useApiResource.js'
import { isNetworkError } from '../../utils/errors.js'
import { describeProjectError } from './projectUtils.js'
import ProjectCard from './ProjectCard.jsx'

export function ProjectSuggestionsModal({ token, onClose }) {
  const closeButtonRef = useRef(null)
  const loadSuggestions = useCallback(
    () => listProjectSuggestions(token, { limit: 100 }).then((payload) => payload.suggestions),
    [token],
  )
  const { data: suggestions, error, isLoading, reload } = useApiResource(loadSuggestions)

  useEffect(() => {
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  function renderContent() {
    if (error) {
      return (
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Não foi possível encontrar sugestões"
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
      return <SkeletonList count={3} label="A encontrar projetos compatíveis…" />
    }

    if (suggestions.length === 0) {
      return (
        <StateMessage icon="sparkle" title="Ainda não há sugestões">
          Atualiza as tuas competências e disponibilidade no perfil para receberes melhores sugestões.
        </StateMessage>
      )
    }

    return (
      <section className="project-grid project-suggestions-grid" aria-label="Projetos sugeridos">
        {suggestions.map(({ project, compatibility }) => (
          <ProjectCard key={project.id} project={project} compatibility={compatibility} />
        ))}
      </section>
    )
  }

  return (
    <div className="project-suggestions-root" role="presentation">
      <div className="project-suggestions-backdrop" aria-hidden="true" onClick={onClose} />
      <section
        className="project-suggestions-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-suggestions-title"
      >
        <header className="project-suggestions-header">
          <div>
            <p className="eyebrow">Para ti</p>
            <h2 id="project-suggestions-title">Projetos sugeridos</h2>
            <p>Com base nas competências e disponibilidade que indicaste no teu perfil.</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button"
            aria-label="Fechar sugestões"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>

        <div className="project-suggestions-content">{renderContent()}</div>
      </section>
    </div>
  )
}

export default ProjectSuggestionsModal
