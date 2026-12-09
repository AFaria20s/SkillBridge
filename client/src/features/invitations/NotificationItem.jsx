import { Link } from 'react-router-dom'
import { formatDate, formatRelative } from '../../utils/format.js'

const NOTIFICATION_TEXT = {
  invitation_received: 'convidou-te para',
  approval_needed: 'enviou um convite ou pedido que precisa da tua aprovação em',
  invitation_accepted: 'aceitou o teu convite ou pedido para',
  invitation_declined: 'recusou o teu convite ou pedido para',
}

// uma notificação da lista; as que estão por ler podem ser marcadas como lidas
export function NotificationItem({ notification, onMarkAsRead }) {
  const actorName = notification.actor?.name ?? 'Utilizador removido'
  const project = notification.project
  const verb = NOTIFICATION_TEXT[notification.type] ?? NOTIFICATION_TEXT.invitation_declined

  return (
    <li className={`activity-item${notification.read ? '' : ' activity-item--unread'}`}>
      <span className="activity-dot" aria-hidden="true" />
      <div className="activity-body">
        <p>
          <strong>{actorName}</strong> {verb}{' '}
          {project?.id ? (
            <Link to={`/app/projetos/${project.id}`}>{project.title}</Link>
          ) : (
            <strong>{project?.title ?? 'um projeto removido'}</strong>
          )}
          .
        </p>
        <time dateTime={notification.createdAt} title={formatDate(notification.createdAt)}>
          {formatRelative(notification.createdAt)}
        </time>
      </div>

      {!notification.read ? (
        <button
          type="button"
          className="button-ghost button--sm"
          onClick={() => onMarkAsRead(notification)}
        >
          Marcar como lida
        </button>
      ) : null}
    </li>
  )
}

export default NotificationItem
