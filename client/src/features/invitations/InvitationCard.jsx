import Avatar from '../../components/Avatar.jsx'

// frase que explica o convite a quem tem de decidir
function describeInvitation(invitation) {
  const projectTitle = invitation.project?.title ?? 'um projeto removido'
  const userName = invitation.user?.name ?? 'Utilizador removido'
  const creatorName = invitation.createdBy?.name ?? 'Utilizador removido'

  if (invitation.status === 'pending_user') {
    return { actor: creatorName, text: <>convidou-te para <strong>{projectTitle}</strong></> }
  }

  if (invitation.type === 'request') {
    return { actor: userName, text: <>pediu para entrar em <strong>{projectTitle}</strong></> }
  }

  return {
    actor: creatorName,
    text: (
      <>
        quer convidar {userName} para <strong>{projectTitle}</strong>
      </>
    ),
  }
}

// convite ou pedido pendente com os botões para aceitar e recusar
export function InvitationCard({ invitation, isBusy, onAccept, onDecline }) {
  const acceptLabel = invitation.status === 'pending_user' ? 'Aceitar' : 'Aprovar'
  const { actor, text } = describeInvitation(invitation)

  return (
    <li className="card invitation-card">
      <Avatar name={actor} />
      <p className="invitation-text">
        <strong>{actor}</strong> {text}
      </p>

      <div className="invitation-actions">
        <button
          type="button"
          className="button-primary button--sm"
          disabled={isBusy}
          aria-busy={isBusy ? 'true' : undefined}
          onClick={() => onAccept(invitation)}
        >
          {acceptLabel}
        </button>
        <button
          type="button"
          className="button-ghost button--sm"
          disabled={isBusy}
          onClick={() => onDecline(invitation)}
        >
          Recusar
        </button>
      </div>
    </li>
  )
}

export default InvitationCard
