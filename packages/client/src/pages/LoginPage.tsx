import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

export const LoginPage: React.FC = () => {
  const navigate = useNavigate()
  const { signInWithGoogle } = useAuthStore()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGoogleAuth = async () => {
    setError('')
    setLoading(true)
    try {
      await signInWithGoogle()
      navigate('/lobby')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Google')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a14] flex items-center justify-center p-4">

      {/* Fondo decorativo sutil */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-900/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-green-900/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-900/40 border border-blue-700/40 rounded-2xl mb-4">
            <span className="text-3xl">🁣</span>
          </div>
          <h1 className="text-4xl font-black text-white tracking-widest mb-2">FEDEDOMINO</h1>
          <p className="text-gray-500 text-sm">Dominó online en tiempo real</p>
        </div>

        {/* Card */}
        <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-8 shadow-2xl backdrop-blur-sm">

          <h2 className="text-xl font-bold text-white text-center mb-1">Bienvenido</h2>
          <p className="text-gray-500 text-sm text-center mb-7">
            Inicia sesión para jugar
          </p>

          {error && (
            <div className="mb-5 p-3 bg-red-900/40 border border-red-800 rounded-xl text-red-300 text-sm text-center">
              {error}
            </div>
          )}

          {/* Botón Google */}
          <button
            onClick={handleGoogleAuth}
            disabled={loading}
            className="w-full bg-white hover:bg-gray-100 disabled:bg-gray-300 disabled:cursor-not-allowed text-gray-900 font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-3 transition-all duration-200 text-base shadow-md hover:shadow-lg"
          >
            {/* Google SVG icon */}
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span>{loading ? 'Conectando...' : 'Continuar con Google'}</span>
          </button>

          {/* Separador */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-800" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-3 bg-gray-900 text-gray-600 text-xs">próximamente</span>
            </div>
          </div>

          {/* Otros métodos (deshabilitados) */}
          <div className="space-y-2 opacity-40">
            <button
              disabled
              className="w-full bg-[#1877F2] text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-3 text-sm cursor-not-allowed"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              Facebook
            </button>
            <button
              disabled
              className="w-full bg-gray-800 border border-gray-700 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-3 text-sm cursor-not-allowed"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.61-2.53 3.44l-.05-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
              </svg>
              Apple
            </button>
          </div>

          {/* Nota legal */}
          <p className="text-center text-gray-600 text-xs mt-6">
            Al continuar aceptas los{' '}
            <a href="#" className="text-blue-500 hover:underline">Términos de Servicio</a>
            {' '}y la{' '}
            <a href="#" className="text-blue-500 hover:underline">Política de Privacidad</a>
          </p>
        </div>

        {/* Features */}
        <div className="mt-8 flex justify-center gap-8 text-center text-xs text-gray-600">
          <div>
            <div className="text-2xl mb-1">🎮</div>
            <div>Multijugador</div>
          </div>
          <div>
            <div className="text-2xl mb-1">⚡</div>
            <div>Tiempo Real</div>
          </div>
          <div>
            <div className="text-2xl mb-1">🏆</div>
            <div>Ranking</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
