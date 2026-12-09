import { useCallback, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { acceptInvitation, declineInvitation, listInvitations } from '../api/invitations.js'
import { listNotifications, markNotificationAsRead } from '../api/notifications.js'
import Icon from '../components/Icon.jsx'
import { SkeletonList } from '../components/Skeleton.jsx'
import StateMessage from '../components/StateMessage.jsx'
import InvitationCard from '../features/invitations/InvitationCard.jsx'
import NotificationItem from '../features/invitations/NotificationItem.jsx'
import { useApiResource } from '../hooks/useApiResource.js'
import { useAuth } from '../hooks/useAuth.js'
import { describeApiError, isNetworkError } from '../utils/errors.js'
import '../features/invitations/invitations.css'

const INVITATION_ERROR_MESSAGES = {
  403: 'Não tens permissão para responder a este convite.',
  404: 'Este convite ou projeto já não existe.',
  409: 'Este convite já não está pendente ou o projeto já está completo.',
}

function describeError(error) {
  return describeApiError(error, INVITATION_ERROR_MESSAGES)
}

// página com os convites por decidir e a lista de notificações
export function NotificationsPage() {
  const { token } = useAuth()
  const { refreshUnreadCount } = useOutletContext()
  const [actionError, setActionError] = useState('')
  const [busyInvitationId, setBusyInvitationId] = useState(null)

  const loadAll = useCallback(
    () =>
      Promise.all([listInvitations(token), listNotifications(token)]).then(
        ([invitationsPayload, notificationsPayload]) => ({
          invitations: [...invitationsPayload.received, ...invitationsPayload.pendingApproval],
          notifications: notificationsPayload.notifications,
        }),
      ),
    [token],
  )
  const { data, error, isLoading, reload, setData } = useApiResource(loadAll, { keepPreviousData: true })

  // aceita ou recusa um convite e volta a carregar a página
  async function answerInvitation(invitation, answer) {
    setBusyInvitationId(invitation.id)
    setActionError('')

    try {
      await answer(token, invitation.id)
      reload()
      refreshUnreadCount()
    } catch (answerError) {
      setActionError(describeError(answerError))
    } finally {
      setBusyInvitationId(null)
    }
  }

  // marca como lida só nesta lista e atualiza o sino
  async function handleMarkAsRead(notification) {
    setActionError('')

    try {
      await markNotificationAsRead(token, notification.id)
    } catch (markError) {
      setActionError(describeError(markError))
      return
    }

    setData((current) => ({
      ...current,
      notifications: current.notifications.map((item) =>
        item.id === notification.id ? { ...item, read: true } : item,
      ),
    }))
    refreshUnreadCount()
  }

  const header = (
    <header className="page-header">
      <div>
        <h1 className="page-title">Notificações</h1>
        <p className="page-subtitle">Convites por responder e novidades dos teus projetos.</p>
      </div>
    </header>
  )

  if (error && !data) {
    return (
      <div className="page page--narrow">
        {header}
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Não foi possível carregar as notificações"
          actions={
            <button type="button" className="button-secondary" onClick={reload}>
              <Icon name="refresh" size={18} />
              Tentar novamente
            </button>
          }
        >
          {describeError(error)}
        </StateMessage>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="page page--narrow">
        {header}
        <SkeletonList count={3} variant="row" label="A carregar notificações…" />
      </div>
    )
  }

  const unread = data.notifications.filter((notification) => !notification.read).length

  return (
    <div className="page page--narrow">
      {header}

      {actionError ? (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      ) : null}

      {data.invitations.length > 0 ? (
        <section className="notifications-section" aria-labelledby="invitations-title">
          <div className="notifications-section-heading">
            <h2 id="invitations-title" className="section-title">
              À espera da tua resposta
            </h2>
            <span className="pill pill--brand">{data.invitations.length}</span>
          </div>
          <ul className="notifications-list">
            {data.invitations.map((invitation) => (
              <InvitationCard
                key={invitation.id}
                invitation={invitation}
                isBusy={busyInvitationId === invitation.id}
                onAccept={(item) => answerInvitation(item, acceptInvitation)}
                onDecline={(item) => answerInvitation(item, declineInvitation)}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="notifications-section" aria-labelledby="activity-title">
        <div className="notifications-section-heading">
          <h2 id="activity-title" className="section-title">
            Atividade
          </h2>
          {unread > 0 ? <span className="muted">{unread} por ler</span> : null}
        </div>

        {data.notifications.length > 0 ? (
          <ul className="activity-list">
            {data.notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={handleMarkAsRead}
              />
            ))}
          </ul>
        ) : (
          <StateMessage icon="bell" title="Tudo em dia">
            {data.invitations.length === 0
              ? 'Não tens convites nem novidades. Quando alguém te convidar ou responder a um pedido, aparece aqui.'
              : 'Ainda não há atividade nos teus projetos.'}
          </StateMessage>
        )}
      </section>
    </div>
  )
}

export default NotificationsPage
