import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import { ApiError } from '../api/client.js'
import { listMessages } from '../api/messages.js'
import { getProject } from '../api/projects.js'
import MessageItem from '../features/chat/MessageItem.jsx'
import { useAuth } from '../hooks/useAuth.js'
import '../features/chat/chat.css'
import '../features/projects/projects.css'

const MAX_MESSAGE_LENGTH = 2000

// traduz os erros ao carregar o chat para mensagens em português
function describeLoadError(error) {
  if (!(error instanceof ApiError)) {
    return 'Ocorreu um erro inesperado. Tenta novamente.'
  }

  if (error.status === 0) {
    return error.message
  }

  if (error.status === 403) {
    return 'Só os membros do projeto podem ver este chat.'
  }

  if (error.status === 404) {
    return 'Este projeto já não existe.'
  }

  return 'O servidor falhou. Tenta novamente daqui a pouco.'
}

// junta o histórico às mensagens que já chegaram por socket, sem repetir nenhuma
function mergeMessages(history, current) {
  const newMessages = current.filter((message) => !history.some((item) => item.id === message.id))
  return [...history, ...newMessages]
}

// chat de um projeto: histórico, mensagens em tempo real e envio de mensagens
export function ChatPage() {
  const { projectId } = useParams()
  const { user, token, signOut } = useAuth()
  const [project, setProject] = useState(null)
  const [messages, setMessages] = useState([])
  const [loadError, setLoadError] = useState('')
  const [chatError, setChatError] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [text, setText] = useState('')
  const socketRef = useRef(null)
  const listEndRef = useRef(null)

  // carrega o projeto (para o título) e o histórico de mensagens
  useEffect(() => {
    let cancelled = false

    Promise.all([getProject(token, projectId), listMessages(token, projectId)])
      .then(([projectPayload, messagesPayload]) => {
        if (cancelled) {
          return
        }

        setProject(projectPayload.project)
        setMessages((current) => mergeMessages(messagesPayload.messages, current))
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        if (error.status === 401) {
          signOut()
          return
        }

        setLoadError(describeLoadError(error))
      })

    return () => {
      cancelled = true
    }
  }, [token, projectId, signOut])

  // liga ao Socket.IO, entra na sala do projeto e recebe as mensagens novas
  useEffect(() => {
    const socket = io({ auth: { token } })
    socketRef.current = socket

    // volta a entrar na sala sempre que a ligação é (re)estabelecida
    function handleConnect() {
      setIsConnected(true)
      setChatError('')
      socket.emit('chat:join', { projectId })
    }

    function handleDisconnect() {
      setIsConnected(false)
    }

    function handleConnectError() {
      setIsConnected(false)
      setChatError('Não foi possível ligar ao chat. A tentar novamente…')
    }

    function handleNewMessage(message) {
      if (message.project !== projectId) {
        return
      }

      setMessages((current) => mergeMessages(current, [message]))
    }

    function handleChatError() {
      setChatError('Não foi possível enviar ou receber mensagens neste chat.')
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)
    socket.on('message:new', handleNewMessage)
    socket.on('chat:error', handleChatError)

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
      socket.off('message:new', handleNewMessage)
      socket.off('chat:error', handleChatError)
      socket.disconnect()
      socketRef.current = null
    }
  }, [token, projectId])

  // desce até à última mensagem sempre que chega uma nova
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  // envia a mensagem; ela aparece na lista quando o servidor a devolve por socket
  function handleSubmit(event) {
    event.preventDefault()
    const trimmedText = text.trim()

    if (!trimmedText || !socketRef.current) {
      return
    }

    socketRef.current.emit('message:send', { projectId, text: trimmedText })
    setText('')
  }

  if (loadError) {
    return (
      <div className="chat-page">
        <div className="projects-empty" role="alert">
          <p>{loadError}</p>
          <Link to="/app/chat" className="button-secondary">Voltar aos chats</Link>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <span>A carregar o chat…</span>
      </div>
    )
  }

  return (
    <div className="chat-page">
      <header className="chat-header">
        <Link to="/app/chat" className="project-back-link">← Chats</Link>
        <h1>{project.title}</h1>
        <p className="chat-status">
          {isConnected ? 'Ligado' : 'A ligar…'} · {project.members.length} membros
        </p>
      </header>

      {chatError ? (
        <p className="form-error" role="alert">
          {chatError}
        </p>
      ) : null}

      {messages.length > 0 ? (
        <ul className="chat-messages" aria-live="polite">
          {messages.map((message) => (
            <MessageItem key={message.id} message={message} isOwn={message.sender?.id === user.id} />
          ))}
          <li ref={listEndRef} aria-hidden="true" />
        </ul>
      ) : (
        <p className="project-detail-muted chat-empty">Ainda não há mensagens. Escreve a primeira!</p>
      )}

      <form className="chat-form" onSubmit={handleSubmit}>
        <label htmlFor="chat-text" className="sr-only">Mensagem</label>
        <input
          id="chat-text"
          type="text"
          value={text}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Escreve uma mensagem"
          autoComplete="off"
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="button-primary" disabled={!isConnected || !text.trim()}>
          Enviar
        </button>
      </form>
    </div>
  )
}

export default ChatPage
