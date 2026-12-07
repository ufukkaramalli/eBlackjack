import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { Socket } from 'node:net'
import { WebSocket, WebSocketServer, type RawData } from 'ws'
import {
  MAX_MP_PAYLOAD_BYTES,
  parseClientMessage,
  type ServerMessage
} from '../../src/shared/multiplayer/protocol'
import { DEFAULT_MAX_ROOMS, RoomManager, type RoomClient } from './roomManager'

export const DEFAULT_PORT = 3121
const HEARTBEAT_INTERVAL_MS = 15_000
const HEARTBEAT_TIMEOUT_MS = 35_000
const TIMER_TICK_MS = 100

export interface CreateMultiplayerServerOptions {
  port?: number
  maxRooms?: number
}

export interface MultiplayerServerHandle {
  port: number
  close: () => Promise<void>
}

function rawDataToUtf8(data: RawData): string {
  if (typeof data === 'string') return data
  if (Buffer.isBuffer(data)) return data.toString('utf8')
  if (Array.isArray(data)) return Buffer.concat(data).toString('utf8')
  return Buffer.from(data).toString('utf8')
}

function parsePathname(rawUrl: string | undefined): string | null {
  try {
    return new URL(rawUrl ?? '/', 'http://127.0.0.1').pathname
  } catch {
    return null
  }
}

/** Create and start the HTTP + WebSocket multiplayer blackjack server. */
export async function createMultiplayerServer(
  options: CreateMultiplayerServerOptions = {}
): Promise<MultiplayerServerHandle> {
  const requestedPort = options.port ?? DEFAULT_PORT
  const maxRooms = options.maxRooms ?? DEFAULT_MAX_ROOMS
  const manager = new RoomManager({ maxRooms })
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MP_PAYLOAD_BYTES })
  const clients = new Map<WebSocket, { handle: RoomClient; lastSeenMs: number }>()

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const pathname = parsePathname(req.url)
    if (req.method === 'GET' && pathname === '/health') {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
      })
      res.end(
        JSON.stringify({
          ok: true,
          rooms: manager.getRoomCount(),
          clients: wss.clients.size
        })
      )
      return
    }

    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: false, error: 'Not found' }))
  })

  server.on('upgrade', (request: IncomingMessage, socket: Socket, head: Buffer) => {
    const pathname = parsePathname(request.url)
    if (pathname !== '/ws' && pathname !== '/') {
      socket.on('error', () => {})
      socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n')
      socket.destroy()
      return
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request)
    })
  })

  wss.on('connection', (ws: WebSocket) => {
    const handle: RoomClient = {
      sendJson(msg: ServerMessage) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(msg))
        }
      },
      close(code = 1000, reason = '') {
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close(code, reason)
        }
      }
    }

    const meta = { handle, lastSeenMs: Date.now() }
    clients.set(ws, meta)

    ws.on('pong', () => {
      meta.lastSeenMs = Date.now()
    })

    ws.on('message', (data: RawData, isBinary: boolean) => {
      meta.lastSeenMs = Date.now()

      if (isBinary) {
        handle.sendJson({
          type: 'error',
          code: 'INVALID_PAYLOAD',
          message: 'Binary frames are not supported'
        })
        return
      }

      const parsed = parseClientMessage(rawDataToUtf8(data))
      if (!parsed.ok) {
        handle.sendJson({
          type: 'error',
          code: parsed.code,
          message: parsed.message
        })
        return
      }

      manager.handleMessage(handle, parsed.msg, Date.now())
    })

    ws.on('close', () => {
      clients.delete(ws)
      manager.handleDisconnect(handle, Date.now())
    })

    ws.on('error', () => {
      // Handled via close event
    })
  })

  const tickTimer = setInterval(() => {
    manager.tick(Date.now())
  }, TIMER_TICK_MS)

  const heartbeatTimer = setInterval(() => {
    const now = Date.now()
    for (const [ws, meta] of clients.entries()) {
      if (now - meta.lastSeenMs >= HEARTBEAT_TIMEOUT_MS) {
        ws.terminate()
        continue
      }
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping()
      }
    }
  }, HEARTBEAT_INTERVAL_MS)

  await new Promise<void>((resolve, reject) => {
    const onError = (err: Error) => {
      clearInterval(tickTimer)
      clearInterval(heartbeatTimer)
      reject(err)
    }
    server.once('error', onError)
    server.listen(requestedPort, () => {
      server.off('error', onError)
      resolve()
    })
  })

  const address = server.address()
  const actualPort = typeof address === 'object' && address ? address.port : requestedPort

  let closePromise: Promise<void> | null = null
  const close = (): Promise<void> => {
    if (closePromise) return closePromise
    closePromise = (async () => {
      clearInterval(tickTimer)
      clearInterval(heartbeatTimer)

      for (const ws of wss.clients) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close(1001, 'Server shutting down')
        }
      }

      if (wss.clients.size > 0) {
        await new Promise<void>((resolve) => {
          let check: ReturnType<typeof setInterval>
          const fallback: ReturnType<typeof setTimeout> = setTimeout(() => {
            clearInterval(check)
            resolve()
          }, 25)
          check = setInterval(() => {
            if (wss.clients.size === 0) {
              clearTimeout(fallback)
              clearInterval(check)
              resolve()
            }
          }, 5)
          fallback.unref()
          check.unref()
        })
      }

      for (const ws of wss.clients) {
        ws.terminate()
      }
      clients.clear()
      manager.clear()

      await new Promise<void>((resolve) => {
        wss.close(() => resolve())
      })

      server.closeAllConnections?.()
      await new Promise<void>((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err)
          else resolve()
        })
      })
    })()
    return closePromise
  }

  return { port: actualPort, close }
}

function parseIntEnv(raw: string | undefined, fallback: number, min: number, max: number): number {
  const trimmed = raw?.trim()
  if (!trimmed || !/^\d+$/.test(trimmed)) return fallback
  const parsed = Number(trimmed)
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback
}

if (require.main === module) {
  const port = parseIntEnv(process.env.PORT, DEFAULT_PORT, 0, 65535)
  const maxRooms = parseIntEnv(process.env.MAX_ROOMS, DEFAULT_MAX_ROOMS, 1, 10000)

  createMultiplayerServer({ port, maxRooms })
    .then((srv) => {
      console.log(`[eBlackjack] Multiplayer server listening on port ${srv.port} (maxRooms=${maxRooms})`)

      let shuttingDown = false
      const shutdown = (signal: string) => {
        if (shuttingDown) return
        shuttingDown = true
        console.log(`[eBlackjack] Received ${signal}, shutting down...`)
        srv
          .close()
          .then(() => process.exit(0))
          .catch((err) => {
            console.error('[eBlackjack] Error during shutdown:', err)
            process.exit(1)
          })
      }

      process.on('SIGTERM', () => shutdown('SIGTERM'))
      process.on('SIGINT', () => shutdown('SIGINT'))
    })
    .catch((err) => {
      console.error('[eBlackjack] Failed to start multiplayer server:', err)
      process.exit(1)
    })
}
