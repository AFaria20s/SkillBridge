import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { getUser } from '../api/users.js'
import LoadingScreen from '../components/LoadingScreen.jsx'
import AvailabilityGrid from '../features/profile/AvailabilityGrid.jsx'
import ProfileCard from '../features/profile/ProfileCard.jsx'
import { CalendarIcon, SkillsIcon } from '../features/profile/SectionIcon.jsx'
import { skillLevelLabel } from '../features/projects/projectUtils.js'
import { useAuth } from '../hooks/useAuth.js'
import '../features/profile/profile.css'

function describeLoadError(error) {
  if (error.status === 404 || error.status === 400) {
    return 'Este utilizador não existe ou foi removido.'
  }

  return error.message || 'Não foi possível carregar o perfil.'
}

// perfil de leitura de outro utilizador
export function UserProfilePage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user, token, signOut } = useAuth()
  const isOwnProfile = userId === user?.id
  // guarda o id carregado: ao mudar de utilizador volta a mostrar o carregamento
  const [state, setState] = useState({ userId: null, profile: null, error: '' })

  useEffect(() => {
    if (isOwnProfile) {
      return undefined
    }

    let cancelled = false

    getUser(token, userId)
      .then((payload) => {
        if (!cancelled) {
          setState({ userId, profile: payload.user, error: '' })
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

        setState({ userId, profile: null, error: describeLoadError(error) })
      })

    return () => {
      cancelled = true
    }
  }, [isOwnProfile, signOut, token, userId])

  if (isOwnProfile) {
    return <Navigate to="/app/perfil" replace />
  }

  if (state.userId !== userId) {
    return <LoadingScreen />
  }

  const backLink = (
    <button type="button" className="profile-back-link" onClick={() => navigate(-1)}>
      ← Voltar
    </button>
  )

  if (state.error) {
    return (
      <section className="profile-page">
        {backLink}
        <p className="profile-empty" role="alert">{state.error}</p>
        <Link to="/app/projetos" className="profile-back-link">Ver projetos</Link>
      </section>
    )
  }

  const { profile } = state
  const skills = profile.skills ?? []

  return (
    <section className="profile-page">
      {backLink}
      <header className="profile-header">
        <h1>Perfil</h1>
      </header>

      <ProfileCard user={profile} />

      <section className="profile-section" aria-labelledby="user-skills-title">
        <div className="profile-section-heading">
          <SkillsIcon />
          <h2 id="user-skills-title">Competências</h2>
          <span className="profile-counter">{skills.length} {skills.length === 1 ? 'ativa' : 'ativas'}</span>
        </div>
        {skills.length > 0 ? (
          <ul className="profile-skills" aria-label="Competências">
            {skills.map((skill) => (
              <li key={skill.name} className="profile-skill profile-skill--active profile-skill--static">
                {skill.name}
                <span className="profile-skill-level">{skillLevelLabel(skill.level)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="profile-empty">Ainda não indicou competências.</p>
        )}
      </section>

      <section className="profile-section" aria-labelledby="user-availability-title">
        <div className="profile-section-heading">
          <CalendarIcon />
          <h2 id="user-availability-title">Disponibilidade semanal</h2>
        </div>
        <AvailabilityGrid availability={profile.availability ?? []} />
      </section>
    </section>
  )
}

export default UserProfilePage
