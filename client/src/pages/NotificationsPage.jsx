import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ApiError } from '../api/client.js'
import { acceptInvitation, declineInvitation, listInvitations } from '../api/invitations.js'
import { listNotifications, markNotificationAsRead } from '../api/notifications.js'
import InvitationCard from '../features/invitations/InvitationCard.jsx'
import NotificationItem from '../features/invitations/NotificationItem.jsx'
import { useAuth } from '../hooks/useAuth.js'
import '../features/invitations/invitations.css'
import '../features/projects/projects.css'

// traduz os erros do servidor para mensagens em português
function describeError(error) {
  if (!(error instanceof ApiError)) {
    return 'Ocorreu um erro inesperado. Tenta novamente.'
  }

  if (error.status === 0) {
    return error.message
  }

  if (error.status === 403) {
    return 'Não tens permissão para responder a este convite.'
  }

  if (error.status === 404) {
    return 'Este convite ou projeto já não existe.'
  }

  if (error.status === 409) {
    return 'Este convite já não está pendente ou o projeto já está completo.'
  }

  return 'O servidor falhou. Tenta novamente daqui a pouco.'
}

// página com os convites por decidir e a lista de notificações
export function NotificationsPage() {
  const { token, signOut } = useAuth()
  const { refreshUnreadCount } = useOutletContext()
  const [reloadCount, setReloadCount] = useState(0)
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyInvitationId, setBusyInvitationId] = useState(null)

  // carrega os convites e as notificações ao abrir a página e depois de cada ação
  useEffect(() => {
    let cancelled = false

    Promise.all([listInvitations(token), listNotifications(token)])
      .then(([invitationsPayload, notificationsPayload]) => {
        if (cancelled) {
          return
        }

        setData({
          received: invitationsPayload.received,
          pendingApproval: invitationsPayload.pendingApproval,
          notifications: notificationsPayload.notifications,
        })
        setLoadError('')
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        if (error.status === 401) {
          signOut()
          return
        }

        setLoadError(describeError(error))
      })

    return () => {
      cancelled = true
    }
  }, [token, signOut, reloadCount])

  function reload() {
    setReloadCount((count) => count + 1)
  }

  // aceita ou recusa um convite e volta a carregar a página
  async function answerInvitation(invitation, answer) {
    setBusyInvitationId(invitation.id)
    setActionError('')

    try {
      await answer(token, invitation.id)
      reload()
    } catch (error) {
      setActionError(describeError(error))
    } finally {
      setBusyInvitationId(null)
    }
  }

  function handleAccept(invitation) {
    return answerInvitation(invitation, acceptInvitation)
  }

  function handleDecline(invitation) {
    return answerInvitation(invitation, declineInvitation)
  }

  // marca como lida só nesta lista e atualiza o sino
  async function handleMarkAsRead(notification) {
    setActionError('')

    try {
      await markNotificationAsRead(token, notification.id)
    } catch (error) {
      setActionError(describeError(error))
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

  if (loadError) {
    return (
      <div className="notifications-page">
        <div className="projects-empty" role="alert">
          <p>{loadError}</p>
          <button type="button" className="button-secondary" onClick={reload}>
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <span>A carregar notificações…</span>
      </div>
    )
  }

  const invitations = [...data.received, ...data.pendingApproval]

  return (
    <div className="notifications-page">
      <header>
        <h1>Notificações</h1>
        <p className="projects-subtitle">Convites por responder e novidades dos teus projetos.</p>
      </header>

      {actionError ? (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      ) : null}

      <section className="notifications-section">
        <h2>Convites</h2>

        {invitations.length > 0 ? (
          <ul className="notifications-list">
            {invitations.map((invitation) => (
              <InvitationCard
                key={invitation.id}
                invitation={invitation}
                isBusy={busyInvitationId === invitation.id}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            ))}
          </ul>
        ) : (
          <p className="project-detail-muted">Não tens convites por responder.</p>
        )}
      </section>

      <section className="notifications-section">
        <h2>Atividade</h2>

        {data.notifications.length > 0 ? (
          <ul className="notifications-list">
            {data.notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={handleMarkAsRead}
              />
            ))}
          </ul>
        ) : (
          <p className="project-detail-muted">Ainda não tens notificações.</p>
        )}
      </section>
    </div>
  )
}

export default NotificationsPage
