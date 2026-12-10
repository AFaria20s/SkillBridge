import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import TextField from '../../components/TextField.jsx'
import {
  JOIN_POLICY_LABELS,
  SKILL_LEVELS,
  describeProjectError,
  skillLevelLabel,
  translateProjectFieldErrors,
  validateProject,
} from './projectUtils.js'

const INITIAL_VALUES = {
  title: '',
  description: '',
  maxMembers: '4',
  joinPolicy: 'owner_only',
  requiredSkills: [],
}

export function CreateProjectForm({ onCreate, onCancel }) {
  const [values, setValues] = useState(INITIAL_VALUES)
  const [skillName, setSkillName] = useState('')
  const [skillLevel, setSkillLevel] = useState('2')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function clearFieldError(name) {
    setFieldErrors((current) => {
      if (!current[name]) {
        return current
      }

      const next = { ...current }
      delete next[name]
      return next
    })
  }

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    clearFieldError(name)
  }

  function handleAddSkill() {
    const name = skillName.trim()

    if (!name) {
      return
    }

    const alreadyAdded = values.requiredSkills.some(
      (skill) => skill.name.toLowerCase() === name.toLowerCase(),
    )

    if (alreadyAdded) {
      setFieldErrors((current) => ({
        ...current,
        requiredSkills: `A competência "${name}" já foi adicionada.`,
      }))
      return
    }

    setValues((current) => ({
      ...current,
      requiredSkills: [...current.requiredSkills, { name, level: Number(skillLevel) }],
    }))
    setSkillName('')
    clearFieldError('requiredSkills')
  }

  function handleSkillKeyDown(event) {
    // Enter adds the skill instead of submitting the whole form
    if (event.key === 'Enter') {
      event.preventDefault()
      handleAddSkill()
    }
  }

  function handleRemoveSkill(name) {
    setValues((current) => ({
      ...current,
      requiredSkills: current.requiredSkills.filter((skill) => skill.name !== name),
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const errors = validateProject(values)
    setFieldErrors(errors)

    if (Object.keys(errors).length > 0) {
      return
    }

    setIsSubmitting(true)

    try {
      await onCreate({
        title: values.title.trim(),
        description: values.description.trim(),
        maxMembers: Number(values.maxMembers),
        joinPolicy: values.joinPolicy,
        requiredSkills: values.requiredSkills,
      })
      setValues(INITIAL_VALUES)
    } catch (error) {
      setFieldErrors(translateProjectFieldErrors(error.fieldErrors))
      setFormError(describeProjectError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="card project-form" onSubmit={handleSubmit} noValidate>
      <header className="project-form-header">
        <h2 className="section-title">Novo projeto</h2>
        <p className="muted">Uma boa descrição diz o que vão construir e que ritmo esperas da equipa.</p>
      </header>

      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}

      <TextField
        label="Título"
        name="title"
        placeholder="Ex.: Projeto para o hackathon de Viana"
        value={values.title}
        onChange={handleChange}
        error={fieldErrors.title}
        maxLength={120}
        required
        autoFocus
      />

      <div className="field">
        <label htmlFor="project-description">Descrição</label>
        <textarea
          id="project-description"
          name="description"
          rows={4}
          placeholder="O que vão fazer e que tipo de pessoas procuras."
          value={values.description}
          onChange={handleChange}
          aria-invalid={fieldErrors.description ? 'true' : undefined}
          maxLength={2000}
          required
        />
        {fieldErrors.description ? (
          <p className="field-error" role="alert">
            {fieldErrors.description}
          </p>
        ) : null}
      </div>

      <TextField
        label="Máximo de membros"
        name="maxMembers"
        type="number"
        min={2}
        max={20}
        value={values.maxMembers}
        onChange={handleChange}
        error={fieldErrors.maxMembers}
        hint="Incluindo tu. Entre 2 e 20."
      />

      {/* regra de entrada na equipa; o dono aprova sempre quem entra */}
      <div className="field">
        <label htmlFor="project-join-policy">Quem pode convidar</label>
        <select id="project-join-policy" name="joinPolicy" value={values.joinPolicy} onChange={handleChange}>
          {Object.entries(JOIN_POLICY_LABELS).map(([policy, label]) => (
            <option key={policy} value={policy}>
              {label}
            </option>
          ))}
        </select>
        <p className="field-hint">
          Com "Todos os membros", qualquer pessoa pode pedir para entrar. Tu aprovas sempre quem entra.
        </p>
      </div>

      <fieldset className="skills-fieldset">
        <legend>Competências procuradas</legend>

        <div className="skill-input-row">
          <input
            className="input"
            type="text"
            placeholder="Ex.: React"
            aria-label="Nome da competência"
            value={skillName}
            onChange={(event) => setSkillName(event.target.value)}
            onKeyDown={handleSkillKeyDown}
            maxLength={50}
          />
          <select
            className="input"
            aria-label="Nível da competência"
            value={skillLevel}
            onChange={(event) => setSkillLevel(event.target.value)}
          >
            {SKILL_LEVELS.map((level) => (
              <option key={level.value} value={level.value}>
                {level.label}
              </option>
            ))}
          </select>
          <button type="button" className="button-secondary" onClick={handleAddSkill}>
            Adicionar
          </button>
        </div>

        {fieldErrors.requiredSkills ? (
          <p className="field-error" role="alert">
            {fieldErrors.requiredSkills}
          </p>
        ) : null}

        {values.requiredSkills.length > 0 ? (
          <ul className="skill-list">
            {values.requiredSkills.map((skill) => (
              <li key={skill.name} className="skill-chip">
                {skill.name}
                <span className="skill-level" aria-label={`nível ${skillLevelLabel(skill.level)}`}>{skill.level}</span>
                <button
                  type="button"
                  className="skill-remove"
                  onClick={() => handleRemoveSkill(skill.name)}
                  aria-label={`Remover ${skill.name}`}
                >
                  <Icon name="close" size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </fieldset>

      <div className="form-actions">
        <button type="submit" className="button-primary" disabled={isSubmitting}>
          {isSubmitting ? 'A criar…' : 'Criar projeto'}
        </button>
        <button type="button" className="button-ghost" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

export default CreateProjectForm
