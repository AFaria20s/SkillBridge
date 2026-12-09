import { useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import TextField from '../../components/TextField.jsx'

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
    <section className="profile-card" aria-label="Identificação">
      <div className="profile-card-identity">
        <Avatar name={user.name} size="lg" />
        <div className="profile-card-text">
          <h2>{user.name}</h2>
          <p>{user.course || 'Curso não indicado'}</p>
        </div>
        {/* sem onSave o cartão é só de leitura (perfil de outra pessoa) */}
        {onSave && !isEditing ? (
          <button type="button" className="button-secondary button--sm" onClick={startEditing}>
            Editar
          </button>
        ) : null}
      </div>

      {!isEditing && user.bio ? <p className="profile-bio">{user.bio}</p> : null}
      {!isEditing && !user.bio && onSave ? (
        <p className="profile-bio profile-bio--empty">
          Ainda não escreveste uma bio. Duas frases sobre o que gostas de fazer ajudam as equipas a
          conhecer-te.
        </p>
      ) : null}

      {isEditing ? (
        <form className="card profile-edit-form" onSubmit={handleSubmit}>
          <TextField
            label="Nome"
            name="name"
            value={values.name}
            onChange={handleChange}
            minLength={2}
            maxLength={100}
            required
            autoFocus
          />
          <TextField
            label="Curso"
            name="course"
            value={values.course}
            onChange={handleChange}
            maxLength={150}
            placeholder="Ex.: Eng. Informática · 3.º ano"
          />
          <TextField
            label="Bio"
            name="bio"
            multiline
            value={values.bio}
            onChange={handleChange}
            maxLength={500}
            rows={3}
            hint={`${values.bio.length}/500`}
          />
          <div className="profile-edit-actions">
            <button type="button" className="button-ghost" onClick={() => setIsEditing(false)} disabled={isSaving}>
              Cancelar
            </button>
            <button type="submit" className="button-primary" disabled={isSaving} aria-busy={isSaving ? 'true' : undefined}>
              {isSaving ? 'A guardar…' : 'Guardar'}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  )
}

export default ProfileCard
