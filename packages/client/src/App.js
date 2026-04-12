import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import LoginPage from './pages/LoginPage';
import LobbyPage from './pages/LobbyPage';
import GamePage from './pages/GamePage';
import JoinPage from './pages/JoinPage';
function App() {
    const { user } = useAuthStore();
    return (_jsx(Router, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/login", element: _jsx(LoginPage, {}) }), _jsx(Route, { path: "/join", element: _jsx(JoinPage, {}) }), _jsx(Route, { path: "/lobby", element: user ? _jsx(LobbyPage, {}) : _jsx(Navigate, { to: "/login" }) }), _jsx(Route, { path: "/game/:tableId", element: user ? _jsx(GamePage, {}) : _jsx(Navigate, { to: "/login" }) }), _jsx(Route, { path: "/", element: _jsx(Navigate, { to: user ? "/lobby" : "/login" }) })] }) }));
}
export default App;
