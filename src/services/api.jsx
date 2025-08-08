import axios from 'axios';

// Crear una instancia de axios con la URL base
const api = axios.create({
    baseURL: 'http://10.0.2.16:3000',
    timeout: 30000,
});

// --- Interceptor ÚNICO para agregar token en las cabeceras de cada petición ---
api.interceptors.request.use(
    (config) => {
        const isAuthRoute =
            config.url.includes('/auth/login') ||
            config.url.includes('/login') ||
            config.url.includes('/auth/validate-account') ||
            config.url.includes('/api/personal/users/register') ||
            config.url.includes('/auth/register') ||
            config.url.includes('/auth/verify-code') ||
            config.url.includes('/verify-code') ||
            config.url.includes('/auth/resend-code');

        if (!isAuthRoute) {
            const token = localStorage.getItem('token');
            const userId = localStorage.getItem('userId');

            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            } else {
            }

            if (userId) {
                config.headers['User-ID'] = userId;
            }
        } else {
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// --- Interceptor ÚNICO para manejar respuestas (incluyendo el 401 y redirección) ---
api.interceptors.response.use(
    (response) => {
        // Procesar respuesta exitosa
        return response;
    },
    (error) => {
        // Manejar error de respuesta
        if (error.response) {
            // El servidor respondió con un código de error
            if (error.response.status === 401) {
                localStorage.removeItem('token');
                localStorage.removeItem('userId');
                localStorage.removeItem('roles');
                // IMPORTANTE: Redirección directa
                window.location.href = '/login'; // Ajusta '/login' a la ruta exacta de tu página de inicio de sesión
            }
        } else if (error.request) {
            // La petición fue hecha pero no se recibió respuesta (ej. sin conexión a internet)
            console.error("No se recibió respuesta del servidor:", error.request);
        } else {
            // Ocurrió un error al configurar la petición (ej. error en la URL)
            console.error("Error al configurar la petición:", error.message);
        }

        return Promise.reject(error);
    }
);

export default api;