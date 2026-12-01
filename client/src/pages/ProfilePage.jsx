import { useCallback, useEffect, useRef, useState } from 'react'
import { updateMyProfile } from '../api/users.js'
import AvailabilityGrid from '../features/profile/AvailabilityGrid.jsx'
import ProfileCard from '../features/profile/ProfileCard.jsx'
import SkillPicker from '../features/profile/SkillPicker.jsx'
import { addSkill, cycleSkill, describeProfileError, toggleSlot } from '../features/profile/profileUtils.js'
import { useAuth } from '../hooks/useAuth.js'
import '../features/profile/profile.css'

// espera um pouco depois do último clique antes de gravar, para não fazer um pedido por clique
const AUTOSAVE_DELAY_MS = 600

const SAVE_MESSAGES = {
  pending: 'Alterações por guardar…',
  saving: 'A guardar…',
  saved: 'Alterações guardadas',
}

function SectionIcon({ children }) {
  return (
    <span className="profile-section-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  )
}

export function ProfilePage() {
  const { user, token, signOut, updateUser } = useAuth()
  const [skills, setSkills] = useState(() => user?.skills ?? [])
  const [availability, setAvailability] = useState(() => user?.availability ?? [])
  const [saveState, setSaveState] = useState({ status: 'idle', error: '' })
  const [isSavingCard, setIsSavingCard] = useState(false)
  const pendingChangesRef = useRef(null)
  const timerRef = useRef(null)

  const handleError = useCallback(
    (error) => {
      if (error.status === 401) {
        signOut()
        return
      }

      setSaveState({ status: 'error', error: describeProfileError(error) })
    },
    [signOut],
  )

  const flushChanges = useCallback(async () => {
    const changes = pendingChangesRef.current
    pendingChangesRef.current = null
    timerRef.current = null

    if (!changes) {
      return
    }

    setSaveState({ status: 'saving', error: '' })

    try {
      const payload = await updateMyProfile(token, changes)
      updateUser(payload.user)
      setSaveState((current) =>
        pendingChangesRef.current ? current : { status: 'saved', error: '' },
      )
    } catch (error) {
      handleError(error)
    }
  }, [handleError, token, updateUser])

  const scheduleSave = useCallback(
    (changes) => {
      pendingChangesRef.current = { ...pendingChangesRef.current, ...changes }
      setSaveState({ status: 'pending', error: '' })
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(flushChanges, AUTOSAVE_DELAY_MS)
    },
    [flushChanges],
  )

  // se sair da página com alterações por gravar, grava logo
  useEffect(
    () => () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
        flushChanges()
      }
    },
    [flushChanges],
  )

  function changeSkills(nextSkills) {
    setSkills(nextSkills)
    scheduleSave({ skills: nextSkills })
  }

  function changeAvailability(nextAvailability) {
    setAvailability(nextAvailability)
    scheduleSave({ availability: nextAvailability })
  }

  async function saveCard(values) {
    setIsSavingCard(true)

    try {
      const payload = await updateMyProfile(token, values)
      updateUser(payload.user)
      setSaveState({ status: 'saved', error: '' })
      return true
    } catch (error) {
      handleError(error)
      return false
    } finally {
      setIsSavingCard(false)
    }
  }

  if (!user) {
    return null
  }

  return (
    <section className="profile-page">
      <header className="profile-header">
        <h1>O meu perfil</h1>
        <p className={`profile-save-status profile-save-status--${saveState.status}`} role="status">
          {saveState.status === 'error' ? saveState.error : SAVE_MESSAGES[saveState.status] ?? ''}
        </p>
      </header>

      <ProfileCard user={user} isSaving={isSavingCard} onSave={saveCard} />

      <section className="profile-section" aria-labelledby="profile-skills-title">
        <div className="profile-section-heading">
          <SectionIcon>
            <path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3Z" />
            <path d="M9.5 21h5" />
          </SectionIcon>
          <h2 id="profile-skills-title">Competências</h2>
          <span className="profile-counter">{skills.length} {skills.length === 1 ? 'ativa' : 'ativas'}</span>
        </div>
        <p className="profile-section-text">
          Clica nas tuas linguagens e ferramentas para ajustar o grau de domínio no projeto.
        </p>
        <SkillPicker
          skills={skills}
          onToggle={(name) => changeSkills(cycleSkill(skills, name))}
          onAdd={(name) => changeSkills(addSkill(skills, name))}
        />
        <p className="profile-hint">Toca para mudar o nível: básico, intermédio, avançado.</p>
      </section>

      <section className="profile-section" aria-labelledby="profile-availability-title">
        <div className="profile-section-heading">
          <SectionIcon>
            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
            <path d="M8 3v4M16 3v4M3.5 10h17" />
          </SectionIcon>
          <h2 id="profile-availability-title">Disponibilidade semanal</h2>
        </div>
        <p className="profile-section-text">
          Marca os períodos em que tens disponibilidade real para reuniões e trabalho conjunto.
        </p>
        <AvailabilityGrid
          availability={availability}
          onToggle={(day, period) => changeAvailability(toggleSlot(availability, day, period))}
        />
      </section>
    </section>
  )
}

export default ProfilePage
