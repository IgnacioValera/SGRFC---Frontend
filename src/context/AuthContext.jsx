import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api'; // Asegúrate de que esta ruta sea correcta

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [authState, setAuthState] = useState({
        isAuthenticated: false,
        token: null,
        userId: null,
        roles: [],
        isVerified: false,
        isLoading: true // Es CRUCIAL que inicie en true
    });

    const getAccountTypeFromRoles = useCallback((roles) => {
        if (!roles || roles.length === 0) {
            return null;
        }
        // Normaliza los roles para asegurarte de que coincidan con lo que esperas
        const normalizedRoles = roles.map(r => r.startsWith('ROLE_') ? r : `ROLE_${r.toUpperCase()}`);

        if (normalizedRoles.includes('ROLE_ADMIN')) return 'admin';
        if (normalizedRoles.includes('ROLE_REGIONAL_UNIT')) return 'regional-unit';
        return null;
    }, []);

    const logout = useCallback(() => {
        try {
            localStorage.removeItem('token');
            localStorage.removeItem('userId');
            localStorage.removeItem('roles');
            localStorage.removeItem('accountType'); // Limpia accountType si lo usas

            setAuthState({
                isAuthenticated: false,
                token: null,
                userId: null,
                roles: [],
                isVerified: false,
                accountType: null,
                isLoading: false // No está cargando después de cerrar sesión
            });
        } catch (error) {
            console.error("Error al cerrar sesión:", error);
            // Podrías mostrar un error al usuario aquí si es relevante
        }
    }, []);

    // Este useEffect se ejecuta UNA VEZ al montar el componente AuthProvider
    // para inicializar el estado de autenticación desde localStorage.
    useEffect(() => {
        const initializeAuth = async () => {
            try {
                const token = localStorage.getItem('token');
                const userId = localStorage.getItem('userId');
                const storedRoles = localStorage.getItem('roles');

                if (token && userId && storedRoles) {
                    const roles = JSON.parse(storedRoles);

                    setAuthState({
                        isAuthenticated: true,
                        token,
                        userId,
                        roles,
                        isVerified: true, // Asumimos verificado si ya hay sesión y token
                        isLoading: false // La carga inicial ha finalizado
                    });
                } else {
                    // Si no hay token en localStorage, el usuario no está autenticado, y la carga ha terminado.
                    setAuthState(prev => ({ ...prev, isAuthenticated: false, isLoading: false }));
                }
            } catch (error) {
                console.error("Error al inicializar el estado de autenticación:", error);
                logout(); // Limpia la sesión si hay algún error inesperado
            }
        };

        initializeAuth();
    }, [logout]); // Dependencia para asegurar que logout siempre es la misma función

    const login = async (email, password) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            const { token, userId, roles } = response.data;

            if (!token || !userId || !roles || !Array.isArray(roles)) {
                throw new Error('No se recibieron los datos de autenticación completos (token, userId, o roles).');
            }

            // Guardar en localStorage
            localStorage.setItem('token', token);
            localStorage.setItem('userId', userId);
            localStorage.setItem('roles', JSON.stringify(roles));

            // Actualizar el estado del contexto
            setAuthState({
                isAuthenticated: true,
                token,
                userId,
                roles,
                isVerified: true,
                isLoading: false // La carga ha finalizado después de un login exitoso
            });

            return true; // Indica éxito
        } catch (error) {
            // Manejo de errores detallado (mantenemos tu lógica existente)
            if (error.response) {
                const status = error.response.status;
                const backendErrorMessage = error.response.data?.error;

                if (backendErrorMessage && backendErrorMessage.includes('Tu correo no ha sido verificado.')) {
                    const verificationError = new Error(backendErrorMessage);
                    verificationError.isVerificationError = true;
                    throw verificationError;
                }
                if (status === 401 || status === 403) {
                    throw new Error(backendErrorMessage || 'Credenciales inválidas o no autorizado.');
                }
                throw new Error(`Error del servidor (${status}): ${backendErrorMessage || 'Error desconocido.'}`);
            } else if (error.request) {
                throw new Error('No se pudo conectar con el servidor. Verifica tu conexión a internet.');
            } else {
                throw new Error(`Error inesperado: ${error.message}`);
            }
        }
    };

    const verifyAccount = async (email, code) => {
        try {
            const response = await api.post('/auth/verify-code', { email, code });
            if (response.data && response.data.message) {
                setAuthState(prev => ({ ...prev, isVerified: true }));
                return true;
            }
            return false;
        } catch (error) {
            throw error;
        }
    };

    return (
        <AuthContext.Provider
            value={{
                ...authState,
                login,
                logout,
                verifyAccount,
                isRegionalUnit: authState.roles.includes('ROLE_REGIONAL_UNIT'),
                isAdmin: authState.roles.includes('ROLE_ADMIN'),
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);