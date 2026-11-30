// hora da mensagem no formato 14:05
function formatTime(isoDate) {
  return new Date(isoDate).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
}

// uma mensagem do chat; as de sistema aparecem ao centro e as próprias à direita
export function MessageItem({ message, isOwn }) {
  if (message.type === 'system') {
    return <li className="chat-system-message">{message.text}</li>
  }

  let className = 'chat-message'

  if (isOwn) {
    className = 'chat-message chat-message--own'
  }

  return (
    <li className={className}>
      {!isOwn ? <p className="chat-message-sender">{message.sender?.name ?? 'Utilizador removido'}</p> : null}
      <p className="chat-message-text">{message.text}</p>
      <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
    </li>
  )
}

export default MessageItem
