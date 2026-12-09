import { formatTime } from '../../utils/format.js'

// uma mensagem do chat; as de sistema aparecem ao centro e as próprias à direita.
// `pendingStatus` ('sending' | 'failed') marca as mensagens otimistas ainda sem confirmação.
export function MessageItem({ message, isOwn, showSender, isGrouped, pendingStatus, onRetry, onDiscard }) {
  if (message.type === 'system') {
    return <li className="chat-system-message">{message.text}</li>
  }

  const classes = ['chat-message']

  if (isOwn) {
    classes.push('chat-message--own')
  }

  if (isGrouped) {
    classes.push('chat-message--grouped')
  }

  if (pendingStatus) {
    classes.push(`chat-message--${pendingStatus}`)
  }

  return (
    <li className={classes.join(' ')}>
      {showSender ? <p className="chat-message-sender">{message.sender?.name ?? 'Utilizador removido'}</p> : null}
      <div className="chat-bubble">
        <p className="chat-message-text">{message.text}</p>
      </div>
      <p className="chat-message-meta">
        {pendingStatus === 'sending' ? <span>A enviar…</span> : null}
        {pendingStatus === 'failed' ? (
          <span className="chat-message-failed" role="alert">
            Não foi enviada.{' '}
            <button type="button" onClick={onRetry}>
              Tentar de novo
            </button>
            {' · '}
            <button type="button" onClick={onDiscard}>
              Descartar
            </button>
          </span>
        ) : null}
        {!pendingStatus ? <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time> : null}
      </p>
    </li>
  )
}

export default MessageItem
