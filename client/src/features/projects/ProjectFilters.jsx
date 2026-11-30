import { useState } from 'react'

const EMPTY_FILTERS = { search: '', skill: '', status: '' }

export function ProjectFilters({ onApply }) {
  const [values, setValues] = useState(EMPTY_FILTERS)
  const [isOpen, setIsOpen] = useState(false)
  const activeFilterCount = Number(Boolean(values.skill)) + Number(Boolean(values.status))

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onApply(values)
    setIsOpen(false)
  }

  function handleClear() {
    setValues(EMPTY_FILTERS)
    onApply(EMPTY_FILTERS)
    setIsOpen(false)
  }

  return (
    <form className="project-filters" onSubmit={handleSubmit} role="search">
      <div className="project-search-row">
        <label className="project-search-field">
          <span className="sr-only">Pesquisar projetos</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input
            name="search"
            type="search"
            placeholder="Pesquisar projetos"
            value={values.search}
            onChange={handleChange}
          />
        </label>

        <button
          type="button"
          className={`filter-toggle${isOpen ? ' filter-toggle--active' : ''}`}
          aria-expanded={isOpen}
          aria-controls="advanced-project-filters"
          onClick={() => setIsOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 7h16M7 12h10M10 17h4" />
          </svg>
          <span>Filtros{activeFilterCount ? ` (${activeFilterCount})` : ''}</span>
        </button>

        <button type="submit" className="search-submit" aria-label="Pesquisar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <span className="sr-only">Pesquisar</span>
        </button>
      </div>

      <div
        className={`advanced-project-filters${isOpen ? ' advanced-project-filters--open' : ''}`}
        id="advanced-project-filters"
      >
        <label className="filter-field">
          <span>Competência</span>
          <input
            name="skill"
            type="text"
            placeholder="Ex.: React"
            value={values.skill}
            onChange={handleChange}
          />
        </label>

        <label className="filter-field">
          <span>Estado</span>
          <select name="status" value={values.status} onChange={handleChange}>
            <option value="">Todos</option>
            <option value="open">Abertos</option>
            <option value="closed">Fechados</option>
          </select>
        </label>

        <div className="filter-actions">
          <button type="submit" className="button-primary">
            Aplicar filtros
          </button>
          <button type="button" className="button-secondary" onClick={handleClear}>
            Limpar
          </button>
        </div>
      </div>
    </form>
  )
}

export default ProjectFilters
