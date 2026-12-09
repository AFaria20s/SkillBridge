import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SEND_TIMEOUT_MS, mergeMessages, useChatSocket } from './useChatSocket.js'

// socket falso: guarda os listeners e deixa o teste disparar eventos do servidor
const sockets = []

function createFakeSocket() {
  const listeners = new Map()

  return {
    active: true,
    emitted: [],
    on(event, handler) {
      listeners.set(event, [...(listeners.get(event) ?? []), handler])
    },
    off(event, handler) {
      listeners.set(
        event,
        (listeners.get(event) ?? []).filter((item) => item !== handler),
      )
    },
    emit(event, payload) {
      this.emitted.push([event, payload])
    },
    disconnect: vi.fn(),
    connect: vi.fn(),
    listenerCount() {
      return [...listeners.values()].reduce((total, handlers) => total + handlers.length, 0)
    },
    // simula um evento vindo do servidor
    serverEmit(event, payload) {
      for (const handler of listeners.get(event) ?? []) {
        handler(payload)
      }
    },
  }
}

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => {
    const socket = createFakeSocket()
    sockets.push(socket)
    return socket
  }),
}))

const listMessagesMock = vi.fn()

vi.mock('../api/messages.js', () => ({
  listMessages: (...args) => listMessagesMock(...args),
}))

const PROJECT = 'p1'
const ME = 'u1'

function message(id, overrides = {}) {
  return {
    id,
    project: PROJECT,
    type: 'user',
    text: `mensagem ${id}`,
    sender: { id: 'u2', name: 'Bruno' },
    createdAt: `2026-12-08T10:0${id.length}:00.000Z`,
    ...overrides,
  }
}

function lastSocket() {
  return sockets[sockets.length - 1]
}

function renderChat(onAuthError = vi.fn()) {
  return renderHook(() => useChatSocket({ projectId: PROJECT, token: 'token', userId: ME, onAuthError }))
}

async function connectAndJoin() {
  await act(async () => {
    lastSocket().serverEmit('connect')
    lastSocket().serverEmit('chat:joined', { projectId: PROJECT })
  })
}

describe('mergeMessages', () => {
  it('não repete ids e mantém a ordem por data', () => {
    const a = message('a', { createdAt: '2026-12-08T10:00:00Z' })
    const b = message('b', { createdAt: '2026-12-08T10:05:00Z' })

    expect(mergeMessages([b], [a, b]).map((item) => item.id)).toEqual(['a', 'b'])
  })
})

describe('useChatSocket', () => {
  beforeEach(() => {
    sockets.length = 0
    listMessagesMock.mockReset()
    listMessagesMock.mockResolvedValue({ messages: [] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('só deixa enviar depois de o servidor confirmar a entrada na sala', async () => {
    const { result } = renderChat()

    await act(async () => lastSocket().serverEmit('connect'))
    expect(result.current.status).toBe('joining')
    expect(lastSocket().emitted).toContainEqual(['chat:join', { projectId: PROJECT }])

    let sent
    act(() => {
      sent = result.current.send('olá')
    })
    expect(sent).toBe(false)

    await act(async () => lastSocket().serverEmit('chat:joined', { projectId: PROJECT }))
    expect(result.current.isReady).toBe(true)
  })

  it('ignora mensagens repetidas e de outros projetos', async () => {
    const { result } = renderChat()
    await connectAndJoin()

    act(() => {
      lastSocket().serverEmit('message:new', message('m1'))
      lastSocket().serverEmit('message:new', message('m1'))
      lastSocket().serverEmit('message:new', message('m2', { project: 'outro' }))
    })

    expect(result.current.messages.map((item) => item.id)).toEqual(['m1'])
  })

  it('mostra a mensagem enviada logo como pendente e troca-a pela confirmada', async () => {
    const { result } = renderChat()
    await connectAndJoin()

    act(() => {
      result.current.send('  olá equipa  ')
    })

    expect(result.current.pending).toMatchObject([{ text: 'olá equipa', status: 'sending' }])
    expect(lastSocket().emitted).toContainEqual(['message:send', { projectId: PROJECT, text: 'olá equipa' }])

    act(() => {
      lastSocket().serverEmit('message:new', message('m9', { text: 'olá equipa', sender: { id: ME, name: 'Ana' } }))
    })

    expect(result.current.pending).toEqual([])
    expect(result.current.messages.map((item) => item.id)).toEqual(['m9'])
  })

  it('marca a mensagem como falhada num chat:error e permite reenviar', async () => {
    const { result } = renderChat()
    await connectAndJoin()

    act(() => {
      result.current.send('vai falhar')
    })
    act(() => {
      lastSocket().serverEmit('chat:error', { error: 'Internal server error' })
    })

    expect(result.current.pending[0].status).toBe('failed')

    act(() => {
      result.current.resend(result.current.pending[0])
    })

    expect(result.current.pending[0].status).toBe('sending')
    expect(lastSocket().emitted.filter(([event]) => event === 'message:send')).toHaveLength(2)
  })

  it('dá a mensagem como falhada se o servidor não responder a tempo', async () => {
    const { result } = renderChat()
    await connectAndJoin()
    vi.useFakeTimers()

    act(() => {
      result.current.send('sem resposta')
    })
    act(() => {
      vi.advanceTimersByTime(SEND_TIMEOUT_MS + 1)
    })

    expect(result.current.pending[0].status).toBe('failed')
  })

  it('volta a pedir o histórico depois de uma reconexão', async () => {
    listMessagesMock
      .mockResolvedValueOnce({ messages: [message('m1')] })
      .mockResolvedValueOnce({ messages: [message('m1'), message('m22')] })
    const { result } = renderChat()

    await waitFor(() => expect(result.current.historyStatus).toBe('ready'))
    await connectAndJoin()

    await act(async () => {
      lastSocket().serverEmit('disconnect', 'transport close')
    })
    expect(result.current.status).toBe('reconnecting')

    await connectAndJoin()

    await waitFor(() => expect(result.current.messages.map((item) => item.id)).toEqual(['m1', 'm22']))
    expect(listMessagesMock).toHaveBeenCalledTimes(2)
  })

  it('termina a sessão quando o servidor recusa o token', async () => {
    const onAuthError = vi.fn()
    const { result } = renderChat(onAuthError)

    act(() => {
      lastSocket().active = false
      lastSocket().serverEmit('connect_error', new Error('Invalid or expired token'))
    })

    expect(result.current.status).toBe('auth_error')
    expect(onAuthError).toHaveBeenCalledTimes(1)
  })

  it('remove todos os listeners e desliga ao desmontar', async () => {
    const { unmount } = renderChat()
    const socket = lastSocket()

    unmount()

    expect(socket.listenerCount()).toBe(0)
    expect(socket.disconnect).toHaveBeenCalled()
  })
})
