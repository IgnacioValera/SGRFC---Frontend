import api from "../services/api";

export const getAllUsers = async () => {
    const response = await api.get("/api/users");
    return response.data;
};

export const createUser = async (user) => {
    try {
        const response = await api.post('/auth/register', user);
        return response.data;
    } catch (error) {
        if (error.response) {
            throw error; // Re-lanza para que el catch en Register.jsx lo maneje
        } else if (error.request) {
            throw error; // Re-lanza para que el catch en Register.jsx lo maneje
        } else {
            throw error; // Re-lanza para que el catch en Register.jsx lo maneje
        }
    }
};

export const getUser = async (id) => {
    try {
        const response = await api.get(`/api/users/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error en getUser:', error);
        throw error;
    }
}

export const updateUser = async (user) => {
    try {
        const response = await api.put(`/api/users/${user.id}`, user);
        return response.data;
    } catch (error) {
        console.error('Error en updateUser:', error);
        throw error;
    }
};

export const updateUserRole = async (user) => {
    try {
        const response = await api.put(`/api/users/role/${user.id}`, user);
        return response.data;
    } catch (error) {
        console.error('Error en updateUser:', error);
        throw error;
    }
};

export const changePassword = async (userId, currentPassword, newPassword) => {
    try {
        const response = await api.put(`/api/users/${userId}/change-password`, {
            currentPassword,
            newPassword
        });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const deleteUser = async (userId) => {
    const response = await api.delete(`/api/users/${userId}`); // Ajusta tu endpoint
    return response.data; // O lo que tu backend devuelva
};

export const getUserByUserId = async (userId) => {
    const response = await api.get(`/api/users/userId/${userId}`);
    return response.data;
}
