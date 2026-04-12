import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { getSocket } from '../services/socket';
export const JoinPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user, token, loading } = useAuthStore();
    const [error, setError] = useState('');
    const tableId = searchParams.get('table');
    useEffect(() => {
        // Si no está autenticado, redirigir a login
        if (!loading && !user) {
            navigate('/login');
            return;
        }
        // Si está autenticado, intentar unirse a la mesa
        if (!loading && user && token && tableId) {
            const socket = getSocket(token);
            socket.emit('table:join', tableId, undefined, (ok, error) => {
                if (ok) {
                    navigate(`/game/${tableId}`);
                }
                else {
                    setError(error || 'No se pudo unir a la mesa');
                }
            });
        }
    }, [user, token, tableId, loading, navigate]);
    if (loading) {
        return (_jsx("div", { className: "min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center", children: _jsx("div", { className: "text-center", children: _jsx("div", { className: "text-2xl font-bold text-white mb-4", children: "Cargando..." }) }) }));
    }
    if (!tableId) {
        return (_jsx("div", { className: "min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-4", children: _jsxs("div", { className: "text-center", children: [_jsx("div", { className: "text-2xl font-bold text-red-500 mb-4", children: "\u274C Enlace Inv\u00E1lido" }), _jsx("p", { className: "text-gray-400 mb-6", children: "El enlace de invitaci\u00F3n no es v\u00E1lido" }), _jsx("button", { onClick: () => navigate('/lobby'), className: "bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded transition", children: "Ir al Lobby" })] }) }));
    }
    if (error) {
        return (_jsx("div", { className: "min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-4", children: _jsxs("div", { className: "text-center", children: [_jsx("div", { className: "text-2xl font-bold text-red-500 mb-4", children: "\u26A0\uFE0F Error" }), _jsx("p", { className: "text-gray-400 mb-6", children: error }), _jsx("button", { onClick: () => navigate('/lobby'), className: "bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded transition", children: "Ir al Lobby" })] }) }));
    }
    return (_jsx("div", { className: "min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center", children: _jsxs("div", { className: "text-center", children: [_jsx("div", { className: "text-2xl font-bold text-white mb-4", children: "Uni\u00E9ndose a la mesa..." }), _jsx("div", { className: "text-gray-400", children: "Por favor espera un momento" })] }) }));
};
export default JoinPage;
