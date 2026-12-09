import { useCallback, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { listMessages } from '../api/messages.js'
import { isAuthError } from '../utils/errors.js'

// quanto tempo uma mensagem pode ficar "a enviar" antes de a darmos como falhada
export const SEND_TIMEOUT_MS = 10000

// erros do middleware de autenticação do servidor (server/src/sockets/chat.js)
const AUTH_ERRORS = ['Authentication required', 'Invalid or expired token']
const FORBIDDEN_JOIN_ERROR = 'Only project members can join the chat'

// junta mensagens novas às atuais, sem repetir ids e por ordem de criação
export function mergeMessages(current, incoming) {
  const known = new Set(current.map((message) => message.id))
  const fresh = incoming.filter((message) => !known.has(message.id))

  if (fresh.length === 0) {
    return current
  }

  return [...current, ...fresh].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
}

let tempCounter = 0

function nextTempId() {
  tempCounter += 1
  return `temp-${Date.now()}-${tempCounter}`
}

/**
 * Chat em tempo real de um projeto.
 *
 * Estados: connecting → joining → ready; reconnecting quando a ligação cai;
 * auth_error (sessão inválida), forbidden (não é membro) ou failed (servidor recusou sem ser auth).
 *
 * - Só deixa enviar depois de `chat:joined`, para a própria mensagem voltar pela sala.
 * - Envio otimista: a mensagem aparece logo como "a enviar" e é trocada pela confirmada
 *   quando o servidor a devolve; com `chat:error` ou sem resposta fica "falhou" e pode ser reenviada.
 * - Depois de uma reconexão volta a pedir o histórico, para recuperar o que chegou entretanto.
 *
 * O componente que usa o hook deve ter `key={projectId}`: mudar de projeto começa tudo do zero.
 */
export function useChatSocket({ projectId, token, userId, onAuthError }) {
  const [status, setStatus] = useState('connecting')
  const [messages, setMessages] = useState([])
  const [pending, setPending] = useState([])
  const [historyStatus, setHistoryStatus] = useState('loading')
  const socketRef = useRef(null)
  const timersRef = useRef(new Map())
  const onAuthErrorRef = useRef(onAuthError)

  useEffect(() => {
    onAuthErrorRef.current = onAuthError
  }, [onAuthError])

  const fetchHistory = useCallback(() => {
    return listMessages(token, projectId)
      .then((payload) => {
        setMessages((current) => mergeMessages(current, payload.messages))
        setHistoryStatus('ready')
      })
      .catch((error) => {
        if (isAuthError(error)) {
          onAuthErrorRef.current?.()
          return
        }

        // se já havia histórico, uma falha num refresh não apaga o ecrã
        setHistoryStatus((current) => (current === 'ready' ? 'ready' : 'error'))
      })
  }, [token, projectId])

  // histórico inicial
  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const markFailed = useCallback((tempId) => {
    setPending((current) =>
      current.map((item) => (item.tempId === tempId && item.status === 'sending' ? { ...item, status: 'failed' } : item)),
    )
    timersRef.current.delete(tempId)
  }, [])

  // ligação Socket.IO
  useEffect(() => {
    const socket = io({ auth: { token } })
    const timers = timersRef.current
    let hasConnectedBefore = false
    socketRef.current = socket

    function handleConnect() {
      setStatus('joining')
      socket.emit('chat:join', { projectId })

      if (hasConnectedBefore) {
        fetchHistory()
      }

      hasConnectedBefore = true
    }

    function handleJoined(payload) {
      if (!payload?.projectId || payload.projectId === projectId) {
        setStatus('ready')
      }
    }

    function handleDisconnect(reason) {
      // "io client disconnect" é o cleanup deste efeito: não mostra nada
      if (reason !== 'io client disconnect') {
        setStatus('reconnecting')
      }
    }

    function handleConnectError(error) {
      if (AUTH_ERRORS.includes(error?.message)) {
        setStatus('auth_error')
        onAuthErrorRef.current?.()
        return
      }

      // o servidor recusou no middleware (socket.active fica false e não volta a tentar sozinho)
      setStatus(socket.active ? 'reconnecting' : 'failed')
    }

    function handleNewMessage(message) {
      if (message.project !== projectId) {
        return
      }

      setMessages((current) => mergeMessages(current, [message]))

      if (message.sender?.id === userId) {
        // troca a primeira pendente com o mesmo texto pela mensagem confirmada
        setPending((current) => {
          const index = current.findIndex((item) => item.status === 'sending' && item.text === message.text)

          if (index === -1) {
            return current
          }

          const confirmed = current[index]
          clearTimeout(timers.get(confirmed.tempId))
          timers.delete(confirmed.tempId)
          return current.filter((_, itemIndex) => itemIndex !== index)
        })
      }
    }

    function handleChatError(payload) {
      if (payload?.error === FORBIDDEN_JOIN_ERROR) {
        setStatus('forbidden')
        return
      }

      // o servidor não diz qual falhou: marca a mais antiga que ainda está a enviar
      setPending((current) => {
        const index = current.findIndex((item) => item.status === 'sending')

        if (index === -1) {
          return current
        }

        const failed = current[index]
        clearTimeout(timers.get(failed.tempId))
        timers.delete(failed.tempId)
        return current.map((item, itemIndex) => (itemIndex === index ? { ...item, status: 'failed' } : item))
      })
    }

    socket.on('connect', handleConnect)
    socket.on('chat:joined', handleJoined)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)
    socket.on('message:new', handleNewMessage)
    socket.on('chat:error', handleChatError)

    return () => {
      socket.off('connect', handleConnect)
      socket.off('chat:joined', handleJoined)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
      socket.off('message:new', handleNewMessage)
      socket.off('chat:error', handleChatError)
      socket.disconnect()
      socketRef.current = null

      for (const timer of timers.values()) {
        clearTimeout(timer)
      }

      timers.clear()
    }
  }, [token, projectId, userId, fetchHistory])

  const emitPending = useCallback(
    (item) => {
      socketRef.current?.emit('message:send', { projectId, text: item.text })
      clearTimeout(timersRef.current.get(item.tempId))
      timersRef.current.set(
        item.tempId,
        setTimeout(() => markFailed(item.tempId), SEND_TIMEOUT_MS),
      )
    },
    [projectId, markFailed],
  )

  // devolve false quando ainda não é possível enviar (o texto fica na caixa)
  const send = useCallback(
    (rawText) => {
      const text = rawText.trim()

      if (!text || status !== 'ready' || !socketRef.current) {
        return false
      }

      const item = { tempId: nextTempId(), text, status: 'sending', createdAt: new Date().toISOString() }
      setPending((current) => [...current, item])
      emitPending(item)
      return true
    },
    [status, emitPending],
  )

  // reenvia uma mensagem que falhou (recebe o item da lista `pending`)
  const resend = useCallback(
    (item) => {
      if (status !== 'ready') {
        return
      }

      setPending((current) =>
        current.map((entry) => (entry.tempId === item.tempId ? { ...entry, status: 'sending' } : entry)),
      )
      emitPending(item)
    },
    [status, emitPending],
  )

  const discard = useCallback((tempId) => {
    setPending((current) => current.filter((entry) => entry.tempId !== tempId))
  }, [])

  // nova tentativa manual quando o servidor recusou a ligação
  const reconnect = useCallback(() => {
    setStatus('connecting')
    socketRef.current?.connect()
  }, [])

  return {
    status,
    isReady: status === 'ready',
    messages,
    pending,
    historyStatus,
    send,
    resend,
    discard,
    reconnect,
    reloadHistory: fetchHistory,
  }
}

export default useChatSocket
