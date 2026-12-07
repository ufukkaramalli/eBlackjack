import {
  isValidWsUrl,
  type ClientMessage,
  type ServerMessage
} from '@shared/multiplayer/protocol'

export const WS_READY_STATE = {
  CONNECTING: 0,
  OPEN: 1,
  CLOSING: 2,
  CLOSED: 3
} as const

export const DEFAULT_PING_INTERVAL_MS = 15_000
export const DEFAULT_RECONNECT_BASE_DELAY_MS = 1_000
export const DEFAULT_MAX_RECONNECT_ATTEMPTS = 5

export interface WebSocketLike {
  readonly readyState: number
  send(data: string): void
  close(code?: number, reason?: string): void
  onopen: ((event: unknown) => void) | null
  onmessage: ((event: { data: unknown }) => void) | null
  onerror: ((event: unknown) => void) | null
  onclose: ((event: { code?: number; reason?: string; wasClean?: boolean }) => void) | null
}

export interface ReconnectSession {
  roomCode: string
  nickname: string
  sessionToken: string
}

export interface MultiplayerClientCloseInfo {
  code: number
  reason: string
  wasClean: boolean
  intentional: boolean
  willReconnect: boolean
}

export interface MultiplayerClientCallbacks {
  onOpen?: () => void
  onMessage?: (message: ServerMessage) => void
  onError?: (error: unknown) => void
  onClose?: (info: MultiplayerClientCloseInfo) => void
  onPingChange?: (pingMs: number | null) => void
  onReconnectingChange?: (reconnecting: boolean, attempt: number) => void
}

export interface MultiplayerClientOptions {
  createWebSocket?: (url: string) => WebSocketLike
  maxReconnectAttempts?: number
  pingIntervalMs?: number
  reconnectBaseDelayMs?: number
}

function unrefTimer(timer: ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>): void {
  ;(timer as { unref?: () => void })?.unref?.()
}

function defaultCreateWebSocket(url: string): WebSocketLike {
  const WebSocketCtor = (
    globalThis as { WebSocket?: new (wsUrl: string) => WebSocketLike }
  ).WebSocket
  if (typeof WebSocketCtor !== 'function') {
    throw new Error('WebSocket constructor is unavailable in this environment')
  }
  return new WebSocketCtor(url)
}

/**
 * WebSocket transport client for multiplayer blackjack rooms.
 * Handles ping/pong RTT heartbeat, clean socket teardown, and bounded exponential backoff reconnect.
 */
export class MultiplayerClient {
  private ws: WebSocketLike | null = null
  private url: string | null = null
  private reconnectSession: ReconnectSession | null = null
  private intentionalDisconnect = false
  private reconnecting = false
  private reconnectAttempts = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private pingTimer: ReturnType<typeof setInterval> | null = null

  private readonly callbacks: MultiplayerClientCallbacks
  private readonly createWebSocket: (url: string) => WebSocketLike
  private readonly maxReconnectAttempts: number
  private readonly pingIntervalMs: number
  private readonly reconnectBaseDelayMs: number

  constructor(
    callbacks: MultiplayerClientCallbacks = {},
    options: MultiplayerClientOptions = {}
  ) {
    this.callbacks = callbacks
    this.createWebSocket = options.createWebSocket ?? defaultCreateWebSocket
    this.maxReconnectAttempts = options.maxReconnectAttempts ?? DEFAULT_MAX_RECONNECT_ATTEMPTS
    this.pingIntervalMs = options.pingIntervalMs ?? DEFAULT_PING_INTERVAL_MS
    this.reconnectBaseDelayMs = options.reconnectBaseDelayMs ?? DEFAULT_RECONNECT_BASE_DELAY_MS
  }

  getUrl(): string | null {
    return this.url
  }

  isOpen(): boolean {
    return this.ws?.readyState === WS_READY_STATE.OPEN
  }

  isOpenTo(url: string): boolean {
    return this.isOpen() && this.url === url.trim()
  }

  isReconnecting(): boolean {
    return this.reconnecting
  }

  setReconnectSession(session: ReconnectSession | null): void {
    this.reconnectSession = session ? { ...session } : null
    if (!this.reconnectSession) {
      this.clearReconnectTimer()
      this.reconnectAttempts = 0
      if (this.reconnecting) {
        this.reconnecting = false
        this.callbacks.onReconnectingChange?.(false, 0)
      }
    }
  }

  connect(url: string): void {
    const normalized = url.trim()
    if (!isValidWsUrl(normalized)) {
      this.callbacks.onError?.(new Error('Invalid WebSocket URL'))
      this.callbacks.onClose?.({
        code: 1006,
        reason: 'Invalid URL',
        wasClean: false,
        intentional: false,
        willReconnect: false
      })
      return
    }

    this.clearReconnectTimer()
    this.stopPingTimer()
    this.teardownSocket(true)

    this.intentionalDisconnect = false
    this.reconnecting = false
    this.reconnectAttempts = 0
    this.url = normalized
    this.openSocket(false)
  }

  send(msg: ClientMessage): boolean {
    if (!this.ws || this.ws.readyState !== WS_READY_STATE.OPEN) {
      return false
    }
    this.ws.send(JSON.stringify(msg))
    return true
  }

  disconnect(): void {
    this.intentionalDisconnect = true
    this.clearReconnectTimer()
    this.stopPingTimer()
    this.reconnectAttempts = 0
    this.reconnectSession = null

    if (this.reconnecting) {
      this.reconnecting = false
      this.callbacks.onReconnectingChange?.(false, 0)
    }

    this.teardownSocket(true)
    this.url = null
  }

  private openSocket(isReconnectAttempt: boolean): void {
    if (!this.url) return
    this.teardownSocket(true)

    let socket: WebSocketLike
    try {
      socket = this.createWebSocket(this.url)
    } catch (err) {
      this.reconnecting = false
      this.reconnectSession = null
      this.reconnectAttempts = 0
      this.callbacks.onReconnectingChange?.(false, 0)
      this.callbacks.onError?.(err)
      this.callbacks.onClose?.({
        code: 1006,
        reason: 'Connection failed',
        wasClean: false,
        intentional: false,
        willReconnect: false
      })
      return
    }

    this.ws = socket

    socket.onopen = () => {
      if (this.ws !== socket) return
      this.startPingTimer()
      if (isReconnectAttempt && this.reconnectSession) {
        this.send({
          type: 'join_room',
          roomCode: this.reconnectSession.roomCode,
          nickname: this.reconnectSession.nickname,
          sessionToken: this.reconnectSession.sessionToken
        })
      }
      this.callbacks.onOpen?.()
    }

    socket.onmessage = (event) => {
      if (this.ws !== socket || typeof event.data !== 'string') return

      let parsed: unknown
      try {
        parsed = JSON.parse(event.data)
      } catch {
        return
      }

      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        typeof (parsed as { type?: unknown }).type !== 'string'
      ) {
        return
      }

      const msg = parsed as ServerMessage
      if (msg.type === 'pong') {
        const rtt = Math.max(0, Date.now() - msg.clientTime)
        this.callbacks.onPingChange?.(rtt)
      } else if (msg.type === 'welcome') {
        this.reconnectAttempts = 0
        if (this.reconnecting) {
          this.reconnecting = false
          this.callbacks.onReconnectingChange?.(false, 0)
        }
      }

      this.callbacks.onMessage?.(msg)
    }

    socket.onerror = (error) => {
      if (this.ws !== socket) return
      this.callbacks.onError?.(error)
    }

    socket.onclose = (ev) => {
      if (this.ws !== socket) return

      this.stopPingTimer()
      this.detachHandlers(socket)
      this.ws = null

      const code = typeof ev?.code === 'number' ? ev.code : 1006
      const reason = typeof ev?.reason === 'string' ? ev.reason : ''
      const wasClean = Boolean(ev?.wasClean)
      const intentional = this.intentionalDisconnect
      const isNonRetryableAppClose = code >= 4000 && code <= 4099

      if (
        !intentional &&
        !isNonRetryableAppClose &&
        this.reconnectSession &&
        this.reconnectAttempts < this.maxReconnectAttempts
      ) {
        const attemptIndex = this.reconnectAttempts
        this.reconnectAttempts += 1
        this.reconnecting = true
        const delayMs = this.reconnectBaseDelayMs * Math.pow(2, attemptIndex)

        this.callbacks.onReconnectingChange?.(true, this.reconnectAttempts)
        this.callbacks.onClose?.({
          code,
          reason,
          wasClean,
          intentional: false,
          willReconnect: true
        })

        this.clearReconnectTimer()
        this.reconnectTimer = setTimeout(() => {
          this.reconnectTimer = null
          if (!this.intentionalDisconnect && this.reconnectSession && this.url) {
            this.openSocket(true)
          }
        }, delayMs)
        unrefTimer(this.reconnectTimer)
        return
      }

      if (!intentional && isNonRetryableAppClose) {
        this.clearReconnectTimer()
        this.reconnectSession = null
        this.reconnecting = false
        this.reconnectAttempts = 0
        this.callbacks.onReconnectingChange?.(false, 0)
      } else {
        const wasReconnecting = this.reconnecting
        this.reconnecting = false
        this.reconnectAttempts = 0
        if (!intentional && wasReconnecting) {
          this.reconnectSession = null
          this.callbacks.onReconnectingChange?.(false, 0)
        }
      }

      this.callbacks.onClose?.({
        code,
        reason,
        wasClean,
        intentional,
        willReconnect: false
      })
    }
  }

  private startPingTimer(): void {
    this.stopPingTimer()
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState === WS_READY_STATE.OPEN) {
        this.send({ type: 'ping', clientTime: Date.now() })
      }
    }, this.pingIntervalMs)
    unrefTimer(this.pingTimer)
  }

  private stopPingTimer(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer)
      this.pingTimer = null
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private detachHandlers(socket: WebSocketLike): void {
    socket.onopen = null
    socket.onmessage = null
    socket.onclose = null
    socket.onerror = () => {}
  }

  private teardownSocket(closeSocket: boolean): void {
    const socket = this.ws
    if (!socket) return
    this.ws = null
    this.detachHandlers(socket)

    if (
      closeSocket &&
      (socket.readyState === WS_READY_STATE.OPEN ||
        socket.readyState === WS_READY_STATE.CONNECTING)
    ) {
      try {
        socket.close(1000, 'Client disconnect')
      } catch {
        // Ignore teardown close errors on closing/unopened sockets
      }
    }
  }
}
