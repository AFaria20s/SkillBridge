import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProject } from '../api/projects.js'
import Icon from '../components/Icon.jsx'
import LoadingScreen from '../components/LoadingScreen.jsx'
import StateMessage from '../components/StateMessage.jsx'
import MessageItem from '../features/chat/MessageItem.jsx'
import { useApiResource } from '../hooks/useApiResource.js'
import { useAuth } from '../hooks/useAuth.js'
import { useChatSocket } from '../hooks/useChatSocket.js'
import { describeApiError, isNetworkError } from '../utils/errors.js'
import { formatDate, pluralize } from '../utils/format.js'
import '../features/chat/chat.css'

const MAX_MESSAGE_LENGTH = 2000
// duas mensagens seguidas da mesma pessoa com menos disto ficam agrupadas
const GROUP_WINDOW_MS = 5 * 60 * 1000
// distância ao fundo (px) a partir da qual já não descemos sozinhos
const NEAR_BOTTOM_PX = 120

const CHAT_ERROR_MESSAGES = {
  403: 'Só os membros do projeto podem ver este chat.',
  404: 'Este projeto já não existe.',
}

const STATUS_TEXT = {
  connecting: 'A ligar…',
  joining: 'A entrar na conversa…',
  ready: 'Ligado',
  reconnecting: 'Ligação perdida. A tentar de novo…',
  failed: 'Não foi possível ligar ao chat.',
  auth_error: 'A sessão expirou.',
  forbidden: 'Já não fazes parte desta equipa.',
}

function dayKey(isoDate) {
  return new Date(isoDate).toDateString()
}

function dayLabel(isoDate) {
  const date = new Date(isoDate)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  if (date.toDateString() === today.toDateString()) {
    return 'Hoje'
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return 'Ontem'
  }

  return formatDate(isoDate)
}

// junta confirmadas e pendentes numa só lista, com separadores de dia e agrupamento por autor
function buildTimeline(messages, pending, user) {
  const pendingAsMessages = pending.map((item) => ({
    id: item.tempId,
    type: 'user',
    text: item.text,
    createdAt: item.createdAt,
    sender: { id: user.id, name: user.name },
    pendingStatus: item.status,
    pendingItem: item,
  }))
  const all = [...messages, ...pendingAsMessages]
  const timeline = []
  let previous = null

  for (const message of all) {
    if (!previous || dayKey(previous.createdAt) !== dayKey(message.createdAt)) {
      timeline.push({ kind: 'day', key: `day-${dayKey(message.createdAt)}`, label: dayLabel(message.createdAt) })
      previous = null
    }

    const isOwn = message.sender?.id === user.id
    const isGrouped =
      previous !== null &&
      previous.type !== 'system' &&
      message.type !== 'system' &&
      previous.sender?.id === message.sender?.id &&
      new Date(message.createdAt) - new Date(previous.createdAt) < GROUP_WINDOW_MS

    timeline.push({ kind: 'message', key: message.id, message, isOwn, isGrouped })
    previous = message
  }

  return timeline
}

function ChatRoom({ project, user, token, onAuthError }) {
  const chat = useChatSocket({ projectId: project.id, token, userId: user.id, onAuthError })
  const [text, setText] = useState('')
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [seenCount, setSeenCount] = useState(0)
  const listRef = useRef(null)
  const nearBottomRef = useRef(true)

  const timeline = buildTimeline(chat.messages, chat.pending, user)
  const totalCount = chat.messages.length + chat.pending.length
  const lastItem = timeline[timeline.length - 1]
  const lastIsOwn = lastItem?.kind === 'message' && lastItem.isOwn

  // desce até ao fim quando chega algo novo, mas só se a pessoa já estava no fundo
  // (ou se a mensagem nova é dela); se estiver a ler mensagens antigas, mostra o aviso
  useLayoutEffect(() => {
    const list = listRef.current

    if (list && (nearBottomRef.current || lastIsOwn)) {
      list.scrollTop = list.scrollHeight
    }
  }, [totalCount, lastIsOwn])

  function handleScroll(event) {
    const list = event.currentTarget
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM_PX
    nearBottomRef.current = nearBottom
    setIsNearBottom(nearBottom)

    if (nearBottom) {
      setSeenCount(totalCount)
    }
  }

  function scrollToBottom() {
    const list = listRef.current

    if (list) {
      list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
    }
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (chat.send(text)) {
      setText('')
    }
  }

  const statusTone = chat.isReady ? 'ok' : ['reconnecting', 'failed', 'auth_error', 'forbidden'].includes(chat.status) ? 'warn' : 'idle'
  const hasUnseen = !isNearBottom && totalCount > seenCount

  return (
    <div className="chat-room">
      <header className="chat-header">
        <Link to="/app/chat" className="icon-button" aria-label="Voltar aos chats">
          <Icon name="arrowLeft" />
        </Link>
        <div className="chat-header-text">
          <h1>
            <Link to={`/app/projetos/${project.id}`}>{project.title}</Link>
          </h1>
          <p className={`chat-status chat-status--${statusTone}`} role="status">
            <span className="chat-status-dot" aria-hidden="true" />
            {STATUS_TEXT[chat.status]}
            <span aria-hidden="true"> · </span>
            {pluralize(project.members.length, 'membro', 'membros')}
          </p>
        </div>
        {chat.status === 'failed' ? (
          <button type="button" className="button-secondary button--sm" onClick={chat.reconnect}>
            Tentar ligar
          </button>
        ) : null}
      </header>

      <div className="chat-scroll" ref={listRef} onScroll={handleScroll}>
        {chat.historyStatus === 'loading' ? (
          <LoadingScreen message="A carregar mensagens…" />
        ) : null}

        {chat.historyStatus === 'error' ? (
          <StateMessage
            variant="error"
            title="Não foi possível carregar as mensagens"
            actions={
              <button type="button" className="button-secondary" onClick={chat.reloadHistory}>
                Tentar novamente
              </button>
            }
          />
        ) : null}

        {chat.historyStatus === 'ready' && timeline.length === 0 ? (
          <div className="chat-empty">
            <p className="state-title">Começa a conversa</p>
            <p className="muted">Apresenta-te à equipa ou partilha o primeiro passo do projeto.</p>
          </div>
        ) : null}

        {timeline.length > 0 ? (
          <ol className="chat-messages" aria-label="Mensagens" aria-live="polite" aria-relevant="additions">
            {timeline.map((item) =>
              item.kind === 'day' ? (
                <li key={item.key} className="chat-day">
                  <span>{item.label}</span>
                </li>
              ) : (
                <MessageItem
                  key={item.key}
                  message={item.message}
                  isOwn={item.isOwn}
                  isGrouped={item.isGrouped}
                  showSender={!item.isOwn && !item.isGrouped}
                  pendingStatus={item.message.pendingStatus}
                  onRetry={() => chat.resend(item.message.pendingItem)}
                  onDiscard={() => chat.discard(item.message.pendingItem.tempId)}
                />
              ),
            )}
          </ol>
        ) : null}
      </div>

      {hasUnseen ? (
        <button type="button" className="chat-new-messages" onClick={scrollToBottom}>
          Novas mensagens
          <Icon name="arrowDown" size={16} />
        </button>
      ) : null}

      <form className="chat-form" onSubmit={handleSubmit}>
        <label htmlFor="chat-text" className="sr-only">
          Mensagem
        </label>
        <input
          id="chat-text"
          className="input"
          type="text"
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={chat.isReady ? 'Escreve uma mensagem' : 'À espera da ligação…'}
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
        />
        <button
          type="submit"
          className="button-primary chat-send"
          disabled={!chat.isReady || !text.trim()}
          aria-label="Enviar"
        >
          <Icon name="send" size={18} />
        </button>
      </form>
    </div>
  )
}

// chat de um projeto: carrega o projeto e abre a sala; mudar de projeto recria a sala (key)
export function ChatPage() {
  const { projectId } = useParams()
  const { user, token, signOut } = useAuth()

  const loadProject = useCallback(
    () => getProject(token, projectId).then((payload) => payload.project),
    [token, projectId],
  )
  const { data: project, error, isLoading, reload } = useApiResource(loadProject)

  if (error) {
    return (
      <div className="page page--narrow">
        <StateMessage
          variant={isNetworkError(error) ? 'offline' : 'error'}
          title="Não foi possível abrir este chat"
          actions={
            <>
              <Link to="/app/chat" className="button-secondary">
                Voltar aos chats
              </Link>
              {isNetworkError(error) ? (
                <button type="button" className="button-ghost" onClick={reload}>
                  Tentar novamente
                </button>
              ) : null}
            </>
          }
        >
          {describeApiError(error, CHAT_ERROR_MESSAGES)}
        </StateMessage>
      </div>
    )
  }

  if (isLoading || !project) {
    return <LoadingScreen message="A carregar o chat…" />
  }

  return <ChatRoom key={project.id} project={project} user={user} token={token} onAuthError={signOut} />
}

export default ChatPage
