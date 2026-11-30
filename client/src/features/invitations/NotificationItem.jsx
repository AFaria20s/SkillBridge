import { formatDate } from '../projects/projectUtils.js'

// texto da notificação conforme o tipo devolvido pelo servidor
function describeNotification(notification) {
  const actorName = notification.actor?.name ?? 'Utilizador removido'
  const projectTitle = notification.project?.title ?? 'um projeto removido'

  if (notification.type === 'invitation_received') {
    return `${actorName} convidou-te para o projeto "${projectTitle}".`
  }

  if (notification.type === 'approval_needed') {
    return `${actorName} enviou um convite ou pedido para o projeto "${projectTitle}" que precisa da tua aprovação.`
  }

  if (notification.type === 'invitation_accepted') {
    return `${actorName} aceitou o teu convite ou pedido para o projeto "${projectTitle}".`
  }

  return `${actorName} recusou o teu convite ou pedido para o projeto "${projectTitle}".`
}

// uma notificação da lista; as que estão por ler podem ser marcadas como lidas
export function NotificationItem({ notification, onMarkAsRead }) {
  let className = 'notification-item'

  if (!notification.read) {
    className = 'notification-item notification-item--unread'
  }

  return (
    <li className={className}>
      <div>
        <p>{describeNotification(notification)}</p>
        <time dateTime={notification.createdAt}>{formatDate(notification.createdAt)}</time>
      </div>

      {!notification.read ? (
        <button type="button" className="button-secondary" onClick={() => onMarkAsRead(notification)}>
          Marcar como lida
        </button>
      ) : null}
    </li>
  )
}

export default NotificationItem
