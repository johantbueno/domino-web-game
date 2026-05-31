import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { getSocket } from '../services/socket'
import DominoTile from '../components/DominoTile'
import type { ChatMessage, PublicGameState, TableInfo, Tile } from '@domino/shared'

// ============================================================
// Helpers
// ============================================================

function canPlayTile(
  tile: Tile,
  boardEnds: { left: number | null; right: number | null }
): boolean {
  if (boardEnds.left === null) return true
  return (
    tile.left === boardEnds.left ||
    tile.right === boardEnds.left ||
    tile.left === boardEnds.right ||
    tile.right === boardEnds.right
  )
}

function validSides(
  tile: Tile,
  boardEnds: { left: number | null; right: number | null }
): ('left' | 'right')[] {
  if (boardEnds.left === null) return ['right']
  const sides: ('left' | 'right')[] = []
  if (tile.left === boardEnds.left || tile.right === boardEnds.left) sides.push('left')
  if (tile.left === boardEnds.right || tile.right === boardEnds.right) sides.push('right')
  return sides
}

// ============================================================
// PlayerCard
// ============================================================

interface PlayerCardProps {
  player?: { userId: string; username: string; tileCount: number; isConnected: boolean }
  isActive: boolean
  score: number
  isLocal?: boolean
  compact?: boolean
}

const PlayerCard: React.FC<PlayerCardProps> = ({ player, isActive, score, isLocal, compact }) => {
  const initial = player?.username?.[0]?.toUpperCase() ?? '?'
  const avatarColor = isLocal ? 'bg-blue-700' : 'bg-slate-600'

  return (
    <div
      className={[
        'flex flex-col items-center gap-1 rounded-xl px-3 py-2 transition-all duration-300',
        isActive
          ? 'bg-amber-900/60 border-2 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
          : 'bg-gray-900/70 border border-gray-700',
        compact ? 'text-xs' : 'text-sm',
        !player ? 'opacity-30' : '',
      ].join(' ')}
    >
      {/* Avatar */}
      <div
        className={[
          'rounded-full flex items-center justify-center font-bold text-white',
          compact ? 'w-8 h-8 text-xs' : 'w-11 h-11 text-sm',
          avatarColor,
          isActive ? 'ring-2 ring-amber-400' : '',
        ].join(' ')}
      >
        {initial}
      </div>

      {/* Nombre */}
      <div className="font-semibold text-white max-w-[80px] truncate text-center">
        {player?.username ?? 'Vacío'}
      </div>

      {/* Score */}
      <div className="text-amber-400 font-bold">{player ? `${score} pts` : '—'}</div>

      {/* Fichas + turno */}
      <div className="flex items-center gap-1 flex-wrap justify-center">
        {player && (
          <span className="text-gray-400 text-[10px]">🁣 {player.tileCount}</span>
        )}
        {isActive && (
          <span className="text-[10px] font-bold text-amber-300 animate-pulse">TURNO</span>
        )}
      </div>
    </div>
  )
}

// ============================================================
// GamePage principal
// ============================================================

export const GamePage: React.FC = () => {
  const { tableId } = useParams<{ tableId: string }>()
  const navigate = useNavigate()
  const { user, token } = useAuthStore()

  // Estado del juego
  const [gameState, setGameState] = useState<PublicGameState | null>(null)
  const [tableInfo, setTableInfo] = useState<TableInfo | null>(null)
  const [myHand, setMyHand] = useState<Tile[]>([])
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])

  // Control UI
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [pendingSides, setPendingSides] = useState<('left' | 'right')[]>([])
  const [chatInput, setChatInput] = useState('')
  const [showChat, setShowChat] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [lastError, setLastError] = useState<string | null>(null)

  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  // ---- Conexión socket ----------------------------------------
  useEffect(() => {
    if (!user || !tableId || !token) {
      navigate('/lobby')
      return
    }

    const socket = getSocket(token)
    socketRef.current = socket

    socket.on('game:state', (state) => {
      setGameState(state)
      // Auto-scroll tablero al final
      setTimeout(() => {
        boardRef.current?.scrollTo({ left: boardRef.current.scrollWidth, behavior: 'smooth' })
      }, 100)
    })

    socket.on('game:your-tiles', (tiles) => {
      setMyHand(tiles)
      setSelectedIdx(null)
      setPendingSides([])
    })

    socket.on('chat:message', (msg) => {
      if (msg.scope === 'table' || msg.tableId === tableId) {
        setChatMessages((prev) => [...prev.slice(-99), msg])
        setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
      }
    })

    socket.on('table:updated', (info) => {
      setTableInfo(info)
    })

    socket.on('game:error', (msg) => {
      setLastError(msg)
      setTimeout(() => setLastError(null), 3000)
    })

    return () => {
      socket.off('game:state')
      socket.off('game:your-tiles')
      socket.off('chat:message')
      socket.off('table:updated')
      socket.off('game:error')
    }
  }, [user, token, tableId, navigate])

  // ---- Handlers -----------------------------------------------

  const handleReady = () => {
    socketRef.current?.emit('table:ready')
    setIsReady(true)
  }

  const handleSelectTile = (idx: number) => {
    if (!gameState || gameState.currentTurn !== user?.uid) return

    const tile = myHand[idx]
    if (!tile) return

    if (!canPlayTile(tile, gameState.boardEnds)) {
      setLastError('Esta ficha no se puede jugar ahora')
      setTimeout(() => setLastError(null), 2000)
      return
    }

    if (selectedIdx === idx) {
      setSelectedIdx(null)
      setPendingSides([])
      return
    }

    const sides = validSides(tile, gameState.boardEnds)

    if (sides.length === 1) {
      // Solo un lado válido → jugar directamente
      placeTile(idx, sides[0])
    } else {
      // Dejar que el jugador elija lado
      setSelectedIdx(idx)
      setPendingSides(sides)
    }
  }

  const placeTile = (idx: number, side: 'left' | 'right') => {
    const tile = myHand[idx]
    if (!tile) return

    socketRef.current?.emit('game:move', { type: 'place', tile, side }, (ok, error) => {
      if (ok) {
        setSelectedIdx(null)
        setPendingSides([])
      } else {
        setLastError(error ?? 'Movimiento inválido')
        setTimeout(() => setLastError(null), 2500)
      }
    })
  }

  const handlePass = () => {
    socketRef.current?.emit('game:move', { type: 'pass' }, (ok, error) => {
      if (!ok) {
        setLastError(error ?? 'No puedes pasar ahora')
        setTimeout(() => setLastError(null), 2500)
      }
    })
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    const text = chatInput.trim()
    if (!text || text.length > 200) return
    socketRef.current?.emit('chat:message', text, 'table')
    setChatInput('')
  }

  const handleLeave = () => {
    socketRef.current?.emit('table:leave')
    navigate('/lobby')
  }

  const handleShare = () => {
    if (!tableId) return
    const link = `${window.location.origin}/join?table=${tableId}`
    navigator.clipboard.writeText(link).then(() => {
      setLastError('✓ Enlace copiado')
      setTimeout(() => setLastError(null), 2000)
    })
  }

  // ---- Helpers de posición ------------------------------------

  const myPlayer = gameState?.players.find((p) => p.userId === user?.uid)
  const mySeat = myPlayer?.seat ?? 0

  const getRelativePlayer = (offset: 1 | 2 | 3) =>
    gameState?.players.find((p) => p.seat === ((mySeat + offset) % 4))

  const rightPlayer = getRelativePlayer(1)
  const topPlayer = getRelativePlayer(2)
  const leftPlayer = getRelativePlayer(3)

  const isMyTurn = gameState?.currentTurn === user?.uid
  const myScore = gameState?.scores[user?.uid ?? ''] ?? 0

  // ---- Render: Sala de espera ----------------------------------

  if (!gameState) {
    const waitingPlayers = tableInfo?.players ?? []
    return (
      <div className="min-h-screen bg-[#0a0a14] flex flex-col items-center justify-center p-4">
        {/* Header */}
        <div className="w-full max-w-md mb-8">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-black text-white tracking-widest">FEDEDOMINO</h1>
            <button
              onClick={handleLeave}
              className="text-sm text-gray-400 hover:text-red-400 transition-colors"
            >
              ✕ Salir
            </button>
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Mesa #{tableId?.substring(0, 6)} · Sala de espera
          </p>
        </div>

        {/* Card sala de espera */}
        <div className="w-full max-w-md bg-gray-900 border border-gray-700 rounded-2xl p-6 space-y-6">
          <div className="text-center">
            <div className="text-lg font-bold text-white mb-1">Esperando jugadores</div>
            <div className="text-gray-400 text-sm">
              {waitingPlayers.length} / {tableInfo?.config?.maxPlayers ?? 4} conectados
            </div>
          </div>

          {/* Lista de jugadores */}
          <div className="space-y-2">
            {waitingPlayers.map((p) => (
              <div
                key={p.userId}
                className="flex items-center gap-3 p-3 bg-gray-800 rounded-lg border border-gray-700"
              >
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                  p.userId === user?.uid ? 'bg-blue-700' : 'bg-slate-600'
                }`}>
                  {p.username[0].toUpperCase()}
                </div>
                <div className="flex-1">
                  <div className="text-white font-semibold text-sm">{p.username}</div>
                  {(p as any).isReady && (
                    <div className="text-green-400 text-xs">✓ Listo</div>
                  )}
                </div>
                {(p as any).isReady && (
                  <div className="text-green-500 text-lg">✓</div>
                )}
              </div>
            ))}

            {/* Slots vacíos */}
            {Array.from({ length: Math.max(0, (tableInfo?.config?.maxPlayers ?? 4) - waitingPlayers.length) }).map((_, i) => (
              <div key={`empty-${i}`} className="flex items-center gap-3 p-3 bg-gray-800/40 rounded-lg border border-dashed border-gray-700">
                <div className="w-9 h-9 rounded-full bg-gray-700 border-2 border-dashed border-gray-600" />
                <div className="text-gray-500 text-sm">Esperando jugador...</div>
              </div>
            ))}
          </div>

          {/* Botón compartir */}
          <button
            onClick={handleShare}
            className="w-full py-2 border border-gray-600 rounded-lg text-gray-300 text-sm hover:border-gray-400 hover:text-white transition-colors"
          >
            📋 Copiar enlace para invitar
          </button>

          {/* Botón Listo */}
          {!isReady ? (
            <button
              onClick={handleReady}
              className="w-full py-3 bg-green-700 hover:bg-green-600 text-white font-bold rounded-xl transition-colors text-lg"
            >
              ✓ Estoy Listo
            </button>
          ) : (
            <div className="w-full py-3 bg-green-900/40 border border-green-700 text-green-400 font-bold rounded-xl text-center">
              ✓ Listo — esperando a los demás...
            </div>
          )}
        </div>

        {lastError && (
          <div className="mt-4 px-4 py-2 bg-amber-900/60 border border-amber-700 text-amber-300 rounded-lg text-sm">
            {lastError}
          </div>
        )}
      </div>
    )
  }

  // ---- Render: Fin de partida ---------------------------------

  if (gameState.status === 'game_over') {
    const winner = gameState.players.find((p) => p.userId === gameState.winner)
    return (
      <div className="min-h-screen bg-[#0a0a14] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-gray-900 border border-gray-700 rounded-2xl p-8 text-center space-y-6">
          <div className="text-5xl">🏆</div>
          <h2 className="text-2xl font-black text-amber-400">Fin de Partida</h2>
          <p className="text-white text-lg font-bold">
            Ganador: <span className="text-amber-300">{winner?.username ?? '—'}</span>
          </p>
          <div className="space-y-2">
            {gameState.players
              .slice()
              .sort((a, b) => (gameState.scores[b.userId] ?? 0) - (gameState.scores[a.userId] ?? 0))
              .map((p, i) => (
                <div key={p.userId} className="flex justify-between items-center p-2 bg-gray-800 rounded-lg text-sm">
                  <span className="text-gray-300">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'} {p.username}
                  </span>
                  <span className="text-amber-400 font-bold">{gameState.scores[p.userId] ?? 0} pts</span>
                </div>
              ))}
          </div>
          <button
            onClick={handleLeave}
            className="w-full py-3 bg-blue-700 hover:bg-blue-600 text-white font-bold rounded-xl transition-colors"
          >
            Volver al Lobby
          </button>
        </div>
      </div>
    )
  }

  // ---- Render: Partida activa ---------------------------------

  const boardTiles = gameState.board ?? []
  const hasValidMove = myHand.some((t) => canPlayTile(t, gameState.boardEnds))

  return (
    <div className="h-screen bg-[#0a0a0a] flex flex-col overflow-hidden select-none">

      {/* ── TopBar ───────────────────────────────────────────── */}
      <header className="flex-none flex items-center justify-between px-4 py-2 bg-gray-950 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <span className="text-lg font-black text-white tracking-widest">FEDEDOMINO</span>
          <span className="text-xs text-gray-500 hidden sm:block">
            Mesa #{tableId?.substring(0, 6)} · Ronda {gameState.round}
          </span>
        </div>

        {gameState.status === 'round_end' && (
          <div className="px-3 py-1 bg-blue-900/60 border border-blue-700 text-blue-300 rounded-full text-xs font-bold animate-pulse">
            Fin de Ronda — nueva ronda en breve...
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="text-xs px-3 py-1.5 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 rounded-lg transition-colors hidden sm:block"
          >
            📋 Invitar
          </button>
          <button
            onClick={() => setShowChat(!showChat)}
            className="text-xs px-3 py-1.5 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 rounded-lg transition-colors"
          >
            💬 Chat
          </button>
          <button
            onClick={handleLeave}
            className="text-xs px-3 py-1.5 bg-red-900/40 border border-red-800 text-red-400 hover:bg-red-800 hover:text-white rounded-lg transition-colors"
          >
            Salir
          </button>
        </div>
      </header>

      {/* ── Mesa de juego ────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* Área de juego principal */}
        <div className="flex-1 flex flex-col gap-2 p-2 sm:p-3 overflow-hidden"
          style={{ background: 'radial-gradient(ellipse at center, #0f2010 0%, #06120a 60%, #030a06 100%)' }}
        >
          {/* P3 — arriba */}
          <div className="flex-none flex justify-center">
            <PlayerCard
              player={topPlayer}
              isActive={gameState.currentTurn === topPlayer?.userId}
              score={gameState.scores[topPlayer?.userId ?? ''] ?? 0}
              compact
            />
          </div>

          {/* Fila central: P4 — Tablero — P2 */}
          <div className="flex-1 flex items-center gap-2 min-h-0">

            {/* P4 — izquierda */}
            <div className="flex-none flex items-center">
              <PlayerCard
                player={leftPlayer}
                isActive={gameState.currentTurn === leftPlayer?.userId}
                score={gameState.scores[leftPlayer?.userId ?? ''] ?? 0}
                compact
              />
            </div>

            {/* Tablero central */}
            <div className="flex-1 min-w-0 flex flex-col items-center gap-2">

              {/* Extremos del tablero */}
              {boardTiles.length > 0 && (
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="px-2 py-0.5 bg-gray-800 rounded font-mono">
                    ◀ {gameState.boardEnds.left ?? '—'}
                  </span>
                  <span className="text-gray-600">─── tablero ───</span>
                  <span className="px-2 py-0.5 bg-gray-800 rounded font-mono">
                    {gameState.boardEnds.right ?? '—'} ▶
                  </span>
                </div>
              )}

              {/* Fichas en el tablero */}
              <div
                ref={boardRef}
                className="w-full overflow-x-auto flex items-center gap-1 py-3 px-4 rounded-xl"
                style={{
                  background: 'rgba(20, 83, 45, 0.3)',
                  border: '1px solid rgba(34, 197, 94, 0.15)',
                  minHeight: 80,
                  scrollbarWidth: 'thin',
                  scrollbarColor: '#fbbf24 transparent',
                }}
              >
                {boardTiles.length === 0 ? (
                  <div className="w-full text-center text-gray-600 text-sm py-4">
                    Tablero vacío · {isMyTurn ? 'Tú empiezas — selecciona una ficha' : 'Esperando la primera jugada...'}
                  </div>
                ) : (
                  <div className="flex items-center gap-1 mx-auto">
                    {boardTiles.map((pt, idx) => (
                      <DominoTile
                        key={idx}
                        left={pt.tile.left}
                        right={pt.tile.right}
                        orientation="horizontal"
                        size="sm"
                        isPlayable={false}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* P2 — derecha */}
            <div className="flex-none flex items-center">
              <PlayerCard
                player={rightPlayer}
                isActive={gameState.currentTurn === rightPlayer?.userId}
                score={gameState.scores[rightPlayer?.userId ?? ''] ?? 0}
                compact
              />
            </div>
          </div>

          {/* P1 — mi mano (abajo) */}
          <div className="flex-none flex flex-col items-center gap-2">
            {/* Mi info */}
            <div className={`flex items-center gap-3 px-4 py-1.5 rounded-full text-sm transition-all ${
              isMyTurn
                ? 'bg-amber-900/50 border border-amber-600 text-amber-300'
                : 'bg-gray-900/60 border border-gray-700 text-gray-400'
            }`}>
              <div className="w-6 h-6 rounded-full bg-blue-700 flex items-center justify-center text-xs font-bold text-white">
                {user?.displayName?.[0]?.toUpperCase() ?? 'T'}
              </div>
              <span className="font-semibold">{user?.displayName ?? 'Tú'}</span>
              <span className="text-amber-400 font-bold">{myScore} pts</span>
              {isMyTurn && <span className="text-amber-300 font-black animate-pulse">● TU TURNO</span>}
            </div>

            {/* Mis fichas */}
            <div
              className="flex items-end gap-1.5 overflow-x-auto px-4 py-2 rounded-xl max-w-full"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}
            >
              {myHand.length === 0 ? (
                <div className="text-gray-500 text-sm py-2">Sin fichas</div>
              ) : (
                myHand.map((tile, idx) => {
                  const playable = isMyTurn && canPlayTile(tile, gameState.boardEnds)
                  return (
                    <DominoTile
                      key={tile.id}
                      left={tile.left}
                      right={tile.right}
                      orientation="vertical"
                      size="md"
                      isSelected={selectedIdx === idx}
                      isPlayable={isMyTurn ? playable : false}
                      onClick={isMyTurn ? () => handleSelectTile(idx) : undefined}
                    />
                  )
                })
              )}
            </div>

            {/* Botones de acción */}
            {isMyTurn && (
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {/* Selección de lado */}
                {selectedIdx !== null && pendingSides.length > 1 && (
                  <div className="flex items-center gap-2 bg-gray-900 border border-amber-700 rounded-xl px-4 py-2">
                    <span className="text-amber-300 text-xs font-semibold">¿En qué lado?</span>
                    {pendingSides.includes('left') && (
                      <button
                        onClick={() => placeTile(selectedIdx, 'left')}
                        className="px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        ◀ Izquierda
                      </button>
                    )}
                    {pendingSides.includes('right') && (
                      <button
                        onClick={() => placeTile(selectedIdx, 'right')}
                        className="px-3 py-1.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-lg transition-colors"
                      >
                        Derecha ▶
                      </button>
                    )}
                    <button
                      onClick={() => { setSelectedIdx(null); setPendingSides([]) }}
                      className="px-2 py-1.5 text-gray-500 hover:text-gray-300 text-xs rounded-lg"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Botón Pasar */}
                {!hasValidMove && (
                  <button
                    onClick={handlePass}
                    className="px-5 py-2 bg-yellow-700 hover:bg-yellow-600 text-white font-bold rounded-xl transition-colors text-sm"
                  >
                    Pasar →
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Panel de Chat (lateral) */}
        {showChat && (
          <div className="flex-none w-72 flex flex-col bg-gray-950 border-l border-gray-800">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <h3 className="text-sm font-bold text-white">Chat de Mesa</h3>
              <button onClick={() => setShowChat(false)} className="text-gray-500 hover:text-white text-lg leading-none">✕</button>
            </div>

            {/* Mensajes */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {chatMessages.length === 0 ? (
                <div className="text-xs text-gray-600 text-center py-4">Sin mensajes aún</div>
              ) : (
                chatMessages.map((msg, i) => (
                  <div key={i} className="text-xs">
                    <span className={`font-bold ${msg.userId === user?.uid ? 'text-blue-400' : 'text-amber-400'}`}>
                      {msg.username}:{' '}
                    </span>
                    <span className="text-gray-300">{msg.text}</span>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-gray-800 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                maxLength={200}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-gray-500"
                placeholder="Mensaje..."
              />
              <button
                type="submit"
                className="px-3 py-2 bg-blue-800 hover:bg-blue-700 text-white text-xs rounded-lg transition-colors"
              >
                →
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Toast de error / info */}
      {lastError && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 bg-gray-900 border border-gray-600 text-white rounded-xl shadow-xl text-sm font-semibold animate-fade-in">
          {lastError}
        </div>
      )}
    </div>
  )
}

export default GamePage
