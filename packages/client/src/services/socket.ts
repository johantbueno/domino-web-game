// ============================================================
// socket.ts — Singleton de Socket.io con token de Firebase Auth
// En dev: conecta vía proxy de Vite → localhost:4000
// En prod: conecta vía nginx → misma URL del frontend
// ============================================================
import { io, Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '@domino/shared'

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null

export function getSocket(token?: string): Socket<ServerToClientEvents, ClientToServerEvents> {
  if (socket?.connected) return socket

  // Conectar vía proxy (dev) o mismo origen (prod)
  const serverUrl = import.meta.env.VITE_SERVER_URL || '/'
  socket = io(serverUrl, {
    auth: { token: token ?? '' },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  })

  return socket
}

export function disconnectSocket() {
  socket?.disconnect()
  socket = null
}
