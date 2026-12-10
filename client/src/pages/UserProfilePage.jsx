import { useCallback } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { getUser } from '../api/users.js'
import Icon from '../components/Icon.jsx'
import LoadingScreen from '../components/LoadingScreen.jsx'
import StateMessage from '../components/StateMessage.jsx'
import InviteToProject from '../features/invitations/InviteToProject.jsx'
import AvailabilityGrid from '../features/profile/AvailabilityGrid.jsx'
import ProfileCard from '../features/profile/ProfileCard.jsx'
import { useApiResource } from '../hooks/useApiResource.js'
import { useAuth } from '../hooks/useAuth.js'
import { describeApiError, isNetworkError } from '../utils/errors.js'
import { skillLevelLabel } from '../utils/format.js'
import '../features/profile/profile.css'

const USER_ERROR_MESSAGES = {
  400: 'Este utilizador não existe ou foi removido.',
  404: 'Este utilizador não existe ou foi removido.',
}

// perfil de leitura de outro utilizador
export function UserProfilePage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user, token } = useAuth()
  const isOwnProfile = userId === user?.id

  const loadProfile = useCallback(
    () => (isOwnProfile ? Promise.resolve(null) : getUser(token, userId).then((payload) => payload.user)),
    [isOwnProfile, token, userId],
  )
  const { data: profile, error, isLoading, reload } = useApiResource(loadProfile)

  if (isOwnProfile) {
    return <Navigate to="/app/perfil" replace />
  }

  const backLink = (
    <button type="button" className="back-link" onClick={() => navigate(-1)}>
      <Icon name="arrowLeft" size={16} />
      Voltar
    </button>
  )

  if (error) {
    const isMissing = error.status === 404 || error.status === 400

    return (
      <div className="page page--narrow profile-page">
        {backLink}
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Perfil indisponível"
          actions={
            isMissing ? (
              <Link to="/app/projetos" className="button-secondary">
                Ver projetos
              </Link>
            ) : (
              <button type="button" className="button-secondary" onClick={reload}>
                Tentar novamente
              </button>
            )
          }
        >
          {describeApiError(error, USER_ERROR_MESSAGES)}
        </StateMessage>
      </div>
    )
  }

  if (isLoading || !profile) {
    return <LoadingScreen message="A carregar o perfil…" />
  }

  const skills = profile.skills ?? []

  return (
    <div className="page page--narrow profile-page">
      {backLink}

      <ProfileCard user={profile} />

      <InviteToProject invitedUser={profile} />

      <section className="profile-section" aria-labelledby="user-skills-title">
        <div className="profile-section-heading">
          <h2 id="user-skills-title" className="section-title">
            Competências
          </h2>
          <span className="profile-counter">
            {skills.length} {skills.length === 1 ? 'ativa' : 'ativas'}
          </span>
        </div>
        {skills.length > 0 ? (
          <ul className="profile-skills" aria-label="Competências">
            {skills.map((skill) => (
              <li key={skill.name} className="profile-skill profile-skill--active profile-skill--static">
                {skill.name}
                <span className="profile-skill-text">{skillLevelLabel(skill.level)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Ainda não indicou competências.</p>
        )}
      </section>

      <section className="profile-section" aria-labelledby="user-availability-title">
        <h2 id="user-availability-title" className="section-title">
          Disponibilidade semanal
        </h2>
        <AvailabilityGrid availability={profile.availability ?? []} />
      </section>
    </div>
  )
}

export default UserProfilePage
