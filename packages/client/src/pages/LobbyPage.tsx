import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { useLobbyStore } from '../stores/lobbyStore'
import { getSocket } from '../services/socket'
import type { Socket } from 'socket.io-client'
import type { TableConfig, ServerToClientEvents, ClientToServerEvents } from '@domino/shared'

interface PlayerStats {
  pos: number
  nick: string
  jg: number
  jp: number
  pje: string
  pf: number
  pc: number
  dif: number
}

export const LobbyPage: React.FC = () => {
  const navigate = useNavigate()
  const { user, token, signOut } = useAuthStore()
  const { tables, users, messages, sendMessage } = useLobbyStore()
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)

  const [chatInput, setChatInput] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [tableConfig, setTableConfig] = useState<TableConfig>({
    maxPlayers: 4,
    pointsToWin: 100,
    rotatingHand: true,
    isPrivate: false,
    password: '',
  })
  const [myStats, setMyStats] = useState<PlayerStats | null>(null)
  const [standings, setStandings] = useState<PlayerStats[]>([])
  const [activeTab, setActiveTab] = useState<'mesas' | 'ranking'>('mesas')
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  // ---- Inicializar socket y stats --------------------------------
  useEffect(() => {
    if (!user) { navigate('/login'); return }

    const socket = getSocket(token ?? undefined)
    socketRef.current = socket

    // Suscribir eventos del lobby
    socket.on('lobby:tables', (tables) => useLobbyStore.getState().setTables(tables))
    socket.on('lobby:users', (users) => useLobbyStore.getState().setOnlineUsers(users))
    socket.on('table:updated', (table) => useLobbyStore.getState().updateTable(table))
    socket.on('chat:message', (msg) => {
      if (msg.scope === 'global') useLobbyStore.getState().addMessage(msg)
    })

    fetch('/api/stats/individual?limit=20')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.standings)) {
          setStandings(data.standings)
          const myNick = user.displayName ?? user.email?.split('@')[0]
          setMyStats(data.standings.find((s: PlayerStats) => s.nick === myNick) ?? null)
        }
      })
      .catch(() => {})

    return () => {
      socket.off('lobby:tables')
      socket.off('lobby:users')
      socket.off('table:updated')
      socket.off('chat:message')
    }
  }, [user, token, navigate])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // ---- Handlers --------------------------------------------------
  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    const text = chatInput.trim()
    if (!text || text.length > 200) return
    sendMessage(text)
    setChatInput('')
  }

  const handleCreateTable = () => {
    socketRef.current?.emit('table:create', tableConfig, (tableId: string) => {
      navigate(`/game/${tableId}`)
    })
    setShowCreateModal(false)
  }

  const handleJoinTable = (tableId: string, isPrivate: boolean) => {
    const password = isPrivate ? prompt('Contraseña de la mesa:') ?? '' : ''
    socketRef.current?.emit('table:join', tableId, password || undefined, (success, error) => {
      if (success) {
        navigate(`/game/${tableId}`)
      } else {
        alert(error ?? 'No se pudo unir a la mesa')
      }
    })
  }

  const nick = user?.displayName ?? user?.email?.split('@')[0] ?? '—'

  return (
    <div className="min-h-screen bg-[#0a0a14] text-white flex flex-col">

      {/* ── Header ──────────────────────────────────────────── */}
      <header className="flex-none flex items-center justify-between px-4 py-3 bg-gray-950 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-black tracking-widest text-white">FEDEDOMINO</h1>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-green-400">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span>{users.length} en línea</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-sm text-gray-400">{nick}</div>
          <button
            onClick={handleLogout}
            className="text-xs px-3 py-1.5 bg-red-900/40 border border-red-800 text-red-400 hover:bg-red-800 hover:text-white rounded-lg transition-colors"
          >
            Salir
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row gap-0 overflow-hidden">

        {/* ── Columna principal ─────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Stats del jugador */}
          <div className="flex-none px-4 pt-4 pb-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Jugados', value: myStats ? myStats.jg + myStats.jp : 0 },
                { label: 'Ganados', value: myStats?.jg ?? 0 },
                { label: 'Perdidos', value: myStats?.jp ?? 0 },
                {
                  label: 'Efectividad',
                  value: myStats ? `${myStats.pje}%` : '0%',
                },
              ].map((stat) => (
                <div key={stat.label} className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center">
                  <div className="text-2xl font-black text-amber-400">{stat.value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex-none flex gap-1 px-4 pb-2 mt-2">
            {(['mesas', 'ranking'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={[
                  'px-4 py-2 rounded-lg text-sm font-semibold transition-colors capitalize',
                  activeTab === tab
                    ? 'bg-blue-800 text-white'
                    : 'text-gray-500 hover:text-gray-300',
                ].join(' ')}
              >
                {tab === 'mesas' ? '🎮 Mesas' : '🏆 Ranking'}
              </button>
            ))}
          </div>

          {/* Contenido del tab */}
          <div className="flex-1 overflow-y-auto px-4 pb-4">

            {activeTab === 'mesas' && (
              <>
                <div className="flex justify-between items-center mb-3">
                  <h2 className="font-bold text-gray-300 text-sm">
                    {tables.length} mesa{tables.length !== 1 ? 's' : ''} activa{tables.length !== 1 ? 's' : ''}
                  </h2>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-800 hover:bg-green-700 text-white font-bold text-sm rounded-xl transition-colors"
                  >
                    + Crear Mesa
                  </button>
                </div>

                {tables.length === 0 ? (
                  <div className="text-center py-16 text-gray-600">
                    <div className="text-4xl mb-3">🎲</div>
                    <div className="text-sm">No hay mesas activas</div>
                    <div className="text-xs mt-1">¡Crea la primera para empezar!</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {tables.map((table) => {
                      const isFull = table.players.length >= table.config.maxPlayers
                      const isPlaying = table.status !== 'waiting'
                      const disabled = isFull || isPlaying
                      return (
                        <div
                          key={table.id}
                          className={[
                            'bg-gray-900 border rounded-xl p-4 transition-all',
                            disabled
                              ? 'border-gray-800 opacity-60 cursor-default'
                              : 'border-gray-700 hover:border-blue-700 cursor-pointer hover:shadow-[0_0_12px_rgba(29,78,216,0.2)]',
                          ].join(' ')}
                          onClick={disabled ? undefined : () => handleJoinTable(table.id, table.config.isPrivate)}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <div className="font-bold text-white text-sm">Mesa #{table.id.substring(0, 6)}</div>
                              <div className="text-xs text-gray-500 mt-0.5">{table.name}</div>
                            </div>
                            <div className={`text-xs px-2 py-1 rounded-full font-semibold ${
                              isPlaying
                                ? 'bg-red-900/50 text-red-400 border border-red-800'
                                : isFull
                                ? 'bg-orange-900/50 text-orange-400 border border-orange-800'
                                : 'bg-green-900/50 text-green-400 border border-green-800'
                            }`}>
                              {isPlaying ? 'Jugando' : isFull ? 'Llena' : 'Libre'}
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-xs text-gray-400">
                            <div>
                              <div className="text-gray-600">Jugadores</div>
                              <div className="font-semibold text-white">
                                {table.players.length}/{table.config.maxPlayers}
                              </div>
                            </div>
                            <div>
                              <div className="text-gray-600">Puntos</div>
                              <div className="font-semibold text-white">{table.config.pointsToWin}</div>
                            </div>
                            <div>
                              <div className="text-gray-600">Tipo</div>
                              <div className="font-semibold text-white">
                                {table.config.isPrivate ? '🔒 Privada' : '🌐 Pública'}
                              </div>
                            </div>
                          </div>

                          {/* Jugadores conectados */}
                          {table.players.length > 0 && (
                            <div className="mt-3 flex gap-1">
                              {table.players.map((p) => (
                                <div key={p.userId} className="w-6 h-6 rounded-full bg-blue-800 flex items-center justify-center text-[10px] font-bold text-white" title={p.username}>
                                  {p.username[0].toUpperCase()}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </>
            )}

            {activeTab === 'ranking' && (
              <div>
                <h2 className="font-bold text-gray-300 text-sm mb-3">Tabla Individual</h2>
                {standings.length === 0 ? (
                  <div className="text-center py-16 text-gray-600 text-sm">No hay estadísticas aún</div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-800">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-gray-900 text-gray-500 border-b border-gray-800">
                          <th className="px-3 py-2 text-left">Pos</th>
                          <th className="px-3 py-2 text-left">Nick</th>
                          <th className="px-3 py-2 text-right">JG</th>
                          <th className="px-3 py-2 text-right">JP</th>
                          <th className="px-3 py-2 text-right">PJE%</th>
                          <th className="px-3 py-2 text-right hidden sm:table-cell">Dif</th>
                        </tr>
                      </thead>
                      <tbody>
                        {standings.map((s) => (
                          <tr
                            key={s.nick}
                            className={[
                              'border-b border-gray-800/50 transition-colors',
                              s.nick === (user?.displayName ?? user?.email?.split('@')[0])
                                ? 'bg-blue-900/20 text-blue-300'
                                : 'text-gray-300 hover:bg-gray-900/50',
                            ].join(' ')}
                          >
                            <td className="px-3 py-2 font-bold">
                              {s.pos === 1 ? '🥇' : s.pos === 2 ? '🥈' : s.pos === 3 ? '🥉' : s.pos}
                            </td>
                            <td className="px-3 py-2 font-semibold">{s.nick}</td>
                            <td className="px-3 py-2 text-right text-green-400">{s.jg}</td>
                            <td className="px-3 py-2 text-right text-red-400">{s.jp}</td>
                            <td className="px-3 py-2 text-right text-amber-400">{s.pje}%</td>
                            <td className={`px-3 py-2 text-right hidden sm:table-cell ${s.dif >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {s.dif >= 0 ? '+' : ''}{s.dif}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar ─────────────────────────────────────────── */}
        <div className="flex-none w-full lg:w-72 flex flex-col border-t lg:border-t-0 lg:border-l border-gray-800 bg-gray-950">

          {/* Usuarios online */}
          <div className="flex-none p-4 border-b border-gray-800">
            <h3 className="text-sm font-bold text-gray-300 mb-2">
              En línea ({users.length})
            </h3>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {users.length === 0 ? (
                <span className="text-xs text-gray-600">Solo tú por ahora</span>
              ) : (
                users.map((u) => (
                  <div key={u.userId} className="flex items-center gap-1 text-xs text-gray-400">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    <span className="truncate max-w-[80px]">{u.username}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Chat global */}
          <div className="flex-1 flex flex-col min-h-0 p-4 gap-3">
            <h3 className="flex-none text-sm font-bold text-gray-300">Chat Global</h3>

            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-[120px] lg:min-h-0"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent' }}>
              {messages.length === 0 ? (
                <div className="text-xs text-gray-600 text-center py-4">Sin mensajes</div>
              ) : (
                messages.map((msg, i) => (
                  <div key={i} className="text-xs">
                    <span className={`font-bold ${msg.userId === user?.uid ? 'text-blue-400' : 'text-amber-400'}`}>
                      {msg.username}:{' '}
                    </span>
                    <span className="text-gray-300 break-all">{msg.text}</span>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                maxLength={200}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-gray-500"
                placeholder="Mensaje..."
              />
              <button
                type="submit"
                className="px-3 py-2 bg-blue-800 hover:bg-blue-700 text-white text-sm font-bold rounded-lg transition-colors"
              >
                →
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* ── Modal: Crear Mesa ──────────────────────────────── */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-xl font-black text-white mb-5">Crear Mesa</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Número de jugadores</label>
                <div className="flex gap-2">
                  {([2, 4] as const).map((n) => (
                    <button
                      key={n}
                      onClick={() => setTableConfig({ ...tableConfig, maxPlayers: n })}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-colors ${
                        tableConfig.maxPlayers === n
                          ? 'bg-blue-700 text-white border-2 border-blue-500'
                          : 'bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-500'
                      }`}
                    >
                      {n} Jugadores
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">Puntos para ganar</label>
                <div className="flex gap-2">
                  {([100, 150, 200] as const).map((p) => (
                    <button
                      key={p}
                      onClick={() => setTableConfig({ ...tableConfig, pointsToWin: p })}
                      className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-colors ${
                        tableConfig.pointsToWin === p
                          ? 'bg-amber-700 text-white border-2 border-amber-500'
                          : 'bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-500'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-800 rounded-xl">
                <span className="text-sm text-gray-300">Mesa privada</span>
                <button
                  onClick={() => setTableConfig({ ...tableConfig, isPrivate: !tableConfig.isPrivate, password: '' })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    tableConfig.isPrivate ? 'bg-blue-700' : 'bg-gray-700'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                      tableConfig.isPrivate ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {tableConfig.isPrivate && (
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Contraseña</label>
                  <input
                    type="password"
                    value={tableConfig.password}
                    onChange={(e) => setTableConfig({ ...tableConfig, password: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-blue-600"
                    placeholder="Contraseña de la mesa..."
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCreateTable}
                className="flex-1 py-3 bg-green-700 hover:bg-green-600 text-white font-black rounded-xl transition-colors"
              >
                Crear
              </button>
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold rounded-xl transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default LobbyPage
