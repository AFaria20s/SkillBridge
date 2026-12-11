import { useCallback, useState } from 'react'
import { createInvite } from '../../api/invitations.js'
import { listProjects } from '../../api/projects.js'
import { useApiResource } from '../../hooks/useApiResource.js'
import { useAuth } from '../../hooks/useAuth.js'
import { describeJoinError } from './invitationUtils.js'

// convidar a pessoa do perfil para um dos projetos onde o utilizador pode convidar
export function InviteToProject({ invitedUser }) {
  const { user, token } = useAuth()
  const [projectId, setProjectId] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSending, setIsSending] = useState(false)

  const loadProjects = useCallback(
    () => listProjects(token, { status: 'open' }).then((payload) => payload.projects),
    [token],
  )
  const { data: projects } = useApiResource(loadProjects)

  // sem projetos carregados não mostra nada; o perfil continua a funcionar
  if (!Array.isArray(projects)) {
    return null
  }

  // projetos abertos com vagas, onde sou membro, posso convidar e a pessoa ainda não está
  const invitableProjects = projects.filter((project) => {
    const memberIds = project.members.map((member) => member.id)
    const canInvite = project.owner?.id === user.id || project.joinPolicy === 'members'

    return (
      memberIds.includes(user.id) &&
      !memberIds.includes(invitedUser.id) &&
      canInvite &&
      memberIds.length < project.maxMembers
    )
  })

  if (invitableProjects.length === 0) {
    return null
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSuccessMessage('')
    setErrorMessage('')

    if (!projectId) {
      setErrorMessage('Escolhe um projeto.')
      return
    }

    setIsSending(true)

    try {
      const payload = await createInvite(token, projectId, invitedUser.id)

      // o convite de um membro ainda tem de ser aprovado pelo dono
      if (payload.invitation.status === 'pending_owner') {
        setSuccessMessage('Convite enviado. Fica à espera da aprovação do dono do projeto.')
      } else {
        setSuccessMessage(`Convite enviado a ${invitedUser.name}.`)
      }

      setProjectId('')
    } catch (error) {
      setErrorMessage(describeJoinError(error))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <section className="profile-section" aria-labelledby="invite-title">
      <h2 id="invite-title" className="section-title">
        Convidar para um projeto
      </h2>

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

      <form className="field" onSubmit={handleSubmit}>
        <label htmlFor="invite-project">Projeto</label>
        <select id="invite-project" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
          <option value="">Escolhe um projeto</option>
          {invitableProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.title}
            </option>
          ))}
        </select>
        <button type="submit" className="button-primary" disabled={isSending}>
          {isSending ? 'A enviar…' : 'Convidar'}
        </button>
      </form>
    </section>
  )
}

export default InviteToProject
