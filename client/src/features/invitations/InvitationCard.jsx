// frase que explica o convite a quem tem de decidir
function describeInvitation(invitation) {
  const projectTitle = invitation.project?.title ?? 'um projeto removido'
  const userName = invitation.user?.name ?? 'Utilizador removido'
  const creatorName = invitation.createdBy?.name ?? 'Utilizador removido'

  if (invitation.status === 'pending_user') {
    return `${creatorName} convidou-te para o projeto "${projectTitle}".`
  }

  if (invitation.type === 'request') {
    return `${userName} pediu para entrar no projeto "${projectTitle}".`
  }

  return `${creatorName} quer convidar ${userName} para o projeto "${projectTitle}".`
}

// convite ou pedido pendente com os botões para aceitar e recusar
export function InvitationCard({ invitation, isBusy, onAccept, onDecline }) {
  let acceptLabel = 'Aprovar'

  if (invitation.status === 'pending_user') {
    acceptLabel = 'Aceitar'
  }

  return (
    <li className="invitation-card">
      <p>{describeInvitation(invitation)}</p>

      <div className="invitation-actions">
        <button
          type="button"
          className="button-primary"
          disabled={isBusy}
          onClick={() => onAccept(invitation)}
        >
          {acceptLabel}
        </button>
        <button
          type="button"
          className="button-secondary"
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
