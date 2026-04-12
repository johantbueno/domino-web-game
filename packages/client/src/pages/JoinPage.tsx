import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { getSocket } from '../services/socket'

export const JoinPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, token, loading } = useAuthStore()

  const [error, setError] = useState('')

  const tableId = searchParams.get('table')

  useEffect(() => {
    // Si no está autenticado, redirigir a login
    if (!loading && !user) {
      navigate('/login')
      return
    }

    // Si está autenticado, intentar unirse a la mesa
    if (!loading && user && token && tableId) {
      const socket = getSocket(token)

      socket.emit('table:join', tableId, undefined, (ok: boolean, error?: string) => {
        if (ok) {
          navigate(`/game/${tableId}`)
        } else {
          setError(error || 'No se pudo unir a la mesa')
        }
      })
    }
  }, [user, token, tableId, loading, navigate])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl font-bold text-white mb-4">Cargando...</div>
        </div>
      </div>
    )
  }

  if (!tableId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-red-500 mb-4">❌ Enlace Inválido</div>
          <p className="text-gray-400 mb-6">El enlace de invitación no es válido</p>
          <button
            onClick={() => navigate('/lobby')}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded transition"
          >
            Ir al Lobby
          </button>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-red-500 mb-4">⚠️ Error</div>
          <p className="text-gray-400 mb-6">{error}</p>
          <button
            onClick={() => navigate('/lobby')}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded transition"
          >
            Ir al Lobby
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
      <div className="text-center">
        <div className="text-2xl font-bold text-white mb-4">Uniéndose a la mesa...</div>
        <div className="text-gray-400">Por favor espera un momento</div>
      </div>
    </div>
  )
}

export default JoinPage
