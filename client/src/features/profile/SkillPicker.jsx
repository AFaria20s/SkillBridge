import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { skillLevelLabel } from '../../utils/format.js'
import { buildSkillOptions } from './profileUtils.js'

export function SkillPicker({ skills, onToggle, onAdd }) {
  const [newSkill, setNewSkill] = useState('')
  const options = buildSkillOptions(skills)

  function handleSubmit(event) {
    event.preventDefault()

    if (newSkill.trim()) {
      onAdd(newSkill)
      setNewSkill('')
    }
  }

  return (
    <>
      <ul className="profile-skills" aria-label="Competências">
        {options.map((option) => {
          const isActive = option.level > 0
          const label = isActive ? skillLevelLabel(option.level) : 'sem nível'

          return (
            <li key={option.name}>
              <button
                type="button"
                className={`profile-skill${isActive ? ' profile-skill--active' : ''}`}
                aria-pressed={isActive}
                aria-label={`${option.name}: ${label}. Clicar para mudar o nível`}
                onClick={() => onToggle(option.name)}
              >
                {option.name}
                {isActive ? (
                  <span className="profile-skill-level" aria-hidden="true">
                    {[1, 2, 3].map((step) => (
                      <span key={step} className={step <= option.level ? 'is-on' : ''} />
                    ))}
                  </span>
                ) : (
                  <Icon name="plus" size={14} />
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <form className="profile-skill-add" onSubmit={handleSubmit}>
        <input
          className="input"
          type="text"
          aria-label="Nova competência"
          placeholder="Outra competência (ex.: Java)"
          value={newSkill}
          maxLength={50}
          onChange={(event) => setNewSkill(event.target.value)}
        />
        <button type="submit" className="button-secondary" disabled={!newSkill.trim()}>
          Adicionar
        </button>
      </form>
    </>
  )
}

export default SkillPicker
