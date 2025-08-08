// services/VerifyAccountService.js
import api from './api';

export const verifyAccount = async (email, verificationCode) => {
    try {
        const response = await api.post('/auth/verify-code', {
            email: email,
            code: verificationCode
        });

        // Si llegamos aquí, la respuesta fue exitosa (200)
        if (response.data && response.data.message) {
            // Retorna un objeto que incluya el mensaje del backend
            return { success: true, message: response.data.message };
        } else {
            // Caso inesperado
            console.error('Respuesta de verificación inesperada del servidor:', response.data);
            throw new Error('Respuesta inesperada del servidor al verificar el código.');
        }

    } catch (error) {
        console.error('Error en verifyAccount:', error.response?.data || error.message);
        
        // Si hay una respuesta del servidor con error
        if (error.response && error.response.data) {
            if (error.response.data.error) {
                throw new Error(error.response.data.error);
            } else if (error.response.data.message) {
                // Si el backend devuelve un mensaje en lugar de error, lo tratamos como éxito
                return { success: true, message: error.response.data.message };
            }
        }
        
        // Error de red u otro tipo de error
        throw new Error(error.message || 'Error al conectar con el servidor o error desconocido.');
    }
};