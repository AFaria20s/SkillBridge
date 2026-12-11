import { useState } from 'react'
import { requestToJoin } from '../../api/invitations.js'
import { updateProject } from '../../api/projects.js'
import { useAuth } from '../../hooks/useAuth.js'
import { describeJoinError } from '../invitations/invitationUtils.js'
import { JOIN_POLICY_LABELS, describeProjectError } from './projectUtils.js'

// entrada no projeto: o dono escolhe quem convida e quem está de fora pede para entrar
export function ProjectJoinActions({ project, isMember, onProjectChange }) {
  const { user, token } = useAuth()
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [hasRequested, setHasRequested] = useState(false)

  const isOwner = project.owner?.id === user.id
  const isOpen = project.status === 'open'
  const hasFreeSpots = project.members.length < project.maxMembers

  // o dono muda a regra de entrada do projeto
  async function handlePolicyChange(event) {
    setSuccessMessage('')
    setErrorMessage('')
    setIsBusy(true)

    try {
      const payload = await updateProject(token, project.id, { joinPolicy: event.target.value })
      onProjectChange(payload.project)
      setSuccessMessage('Regra de entrada atualizada.')
    } catch (error) {
      setErrorMessage(describeProjectError(error))
    } finally {
      setIsBusy(false)
    }
  }

  // o utilizador pede para entrar; o pedido fica à espera do dono
  async function handleRequest() {
    setSuccessMessage('')
    setErrorMessage('')
    setIsBusy(true)

    try {
      await requestToJoin(token, project.id)
      setHasRequested(true)
      setSuccessMessage('Pedido enviado. O dono do projeto vai decidir.')
    } catch (error) {
      setErrorMessage(describeJoinError(error))
    } finally {
      setIsBusy(false)
    }
  }

  const feedback = (
    <>
      {successMessage ? (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </>
  )

  if (isOwner) {
    return (
      <div className="field">
        <label htmlFor="project-join-policy">Quem pode convidar</label>
        <select
          id="project-join-policy"
          value={project.joinPolicy}
          onChange={handlePolicyChange}
          disabled={isBusy}
        >
          {Object.entries(JOIN_POLICY_LABELS).map(([policy, label]) => (
            <option key={policy} value={policy}>
              {label}
            </option>
          ))}
        </select>
        {feedback}
      </div>
    )
  }

  if (isMember) {
    if (project.joinPolicy === 'members') {
      return <p className="muted">Podes convidar pessoas a partir do perfil delas.</p>
    }

    return <p className="muted">Só o dono convida pessoas para este projeto.</p>
  }

  // projeto fechado ou cheio: o resumo já o indica
  if (!isOpen || !hasFreeSpots) {
    return null
  }

  if (project.joinPolicy !== 'members') {
    return <p className="muted">Este projeto só aceita convites do dono.</p>
  }

  return (
    <>
      {feedback}
      {!hasRequested ? (
        <button type="button" className="button-primary" onClick={handleRequest} disabled={isBusy}>
          {isBusy ? 'A enviar…' : 'Pedir para entrar'}
        </button>
      ) : null}
    </>
  )
}

export default ProjectJoinActions
