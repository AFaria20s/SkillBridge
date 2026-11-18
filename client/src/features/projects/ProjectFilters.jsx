import { useState } from 'react'

const EMPTY_FILTERS = { search: '', skill: '', status: '' }

export function ProjectFilters({ onApply }) {
  const [values, setValues] = useState(EMPTY_FILTERS)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onApply(values)
  }

  function handleClear() {
    setValues(EMPTY_FILTERS)
    onApply(EMPTY_FILTERS)
  }

  return (
    <form className="project-filters" onSubmit={handleSubmit} role="search">
      <label className="filter-field">
        <span>Pesquisar</span>
        <input
          name="search"
          type="search"
          placeholder="Título ou descrição"
          value={values.search}
          onChange={handleChange}
        />
      </label>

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
          Filtrar
        </button>
        <button type="button" className="button-secondary" onClick={handleClear}>
          Limpar
        </button>
      </div>
    </form>
  )
}

export default ProjectFilters
