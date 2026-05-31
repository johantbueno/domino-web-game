import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import LoginPage from './pages/LoginPage'
import LobbyPage from './pages/LobbyPage'
import GamePage from './pages/GamePage'
import JoinPage from './pages/JoinPage'

function App() {
  const { user, loading, init } = useAuthStore()

  useEffect(() => {
    const unsubscribe = init()
    return unsubscribe
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center space-y-6">
          <h1 className="text-5xl font-black text-white tracking-widest">FEDEDOMINO</h1>
          <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 text-sm tracking-wide">Conectando...</p>
        </div>
      </div>
    )
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="/lobby" element={user ? <LobbyPage /> : <Navigate to="/login" replace />} />
        <Route path="/game/:tableId" element={user ? <GamePage /> : <Navigate to="/login" replace />} />
        <Route path="/" element={<Navigate to={user ? '/lobby' : '/login'} replace />} />
      </Routes>
    </Router>
  )
}

export default App
