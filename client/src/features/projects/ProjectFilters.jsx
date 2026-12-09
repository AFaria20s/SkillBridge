import { useState } from 'react'
import Icon from '../../components/Icon.jsx'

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
          <Icon name="search" size={18} strokeWidth={1.5} />
          <input
            className="input"
            name="search"
            type="search"
            placeholder="Pesquisar por título ou descrição"
            value={values.search}
            onChange={handleChange}
          />
        </label>

        <button
          type="button"
          className={`button-secondary filter-toggle${isOpen ? ' filter-toggle--active' : ''}`}
          aria-expanded={isOpen}
          aria-controls="advanced-project-filters"
          onClick={() => setIsOpen((open) => !open)}
        >
          <Icon name="filter" size={18} />
          <span>Filtros{activeFilterCount ? ` (${activeFilterCount})` : ''}</span>
        </button>

        <button type="submit" className="button-primary search-submit" aria-label="Pesquisar">
          <Icon name="search" size={18} />
        </button>
      </div>

      <div
        className={`advanced-project-filters${isOpen ? ' advanced-project-filters--open' : ''}`}
        id="advanced-project-filters"
      >
        <label className="field">
          <span className="field-label">Competência</span>
          <input
            className="input"
            name="skill"
            type="text"
            placeholder="Ex.: React"
            value={values.skill}
            onChange={handleChange}
          />
        </label>

        <label className="field">
          <span className="field-label">Estado</span>
          <select className="input" name="status" value={values.status} onChange={handleChange}>
            <option value="">Todos</option>
            <option value="open">Abertos</option>
            <option value="closed">Fechados</option>
          </select>
        </label>

        <div className="filter-actions">
          <button type="submit" className="button-primary">
            Aplicar
          </button>
          <button type="button" className="button-ghost" onClick={handleClear}>
            Limpar
          </button>
        </div>
      </div>
    </form>
  )
}

export default ProjectFilters
