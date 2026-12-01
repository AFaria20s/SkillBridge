import { useState } from 'react'
import { getInitials } from './profileUtils.js'

export function ProfileCard({ user, isSaving, onSave }) {
  const [isEditing, setIsEditing] = useState(false)
  const [values, setValues] = useState({ name: '', course: '', bio: '' })

  function startEditing() {
    setValues({ name: user.name ?? '', course: user.course ?? '', bio: user.bio ?? '' })
    setIsEditing(true)
  }

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (await onSave(values)) {
      setIsEditing(false)
    }
  }

  return (
    <section className="profile-card">
      <div className="profile-card-identity">
        <span className="profile-avatar" aria-hidden="true">
          {getInitials(user.name)}
          <span className="profile-avatar-badge" />
        </span>
        <div className="profile-card-text">
          <h2>{user.name}</h2>
          <p>{user.course || 'Curso não indicado'}</p>
        </div>
        {/* sem onSave o cartão é só de leitura (perfil de outra pessoa) */}
        {onSave && !isEditing ? (
          <button type="button" className="profile-edit-button" onClick={startEditing}>
            Editar
          </button>
        ) : null}
      </div>

      {!isEditing && user.bio ? <p className="profile-bio">{user.bio}</p> : null}

      {isEditing ? (
        <form className="profile-edit-form" onSubmit={handleSubmit}>
          <label>
            Nome
            <input name="name" value={values.name} onChange={handleChange} minLength={2} maxLength={100} required />
          </label>
          <label>
            Curso
            <input name="course" value={values.course} onChange={handleChange} maxLength={150} placeholder="Ex.: Eng. Informática · 3.º ano" />
          </label>
          <label>
            Bio
            <textarea name="bio" value={values.bio} onChange={handleChange} maxLength={500} rows={3} />
          </label>
          <div className="profile-edit-actions">
            <button type="button" className="button-secondary" onClick={() => setIsEditing(false)} disabled={isSaving}>
              Cancelar
            </button>
            <button type="submit" className="button-primary" disabled={isSaving}>
              {isSaving ? 'A guardar…' : 'Guardar'}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  )
}

export default ProfileCard
