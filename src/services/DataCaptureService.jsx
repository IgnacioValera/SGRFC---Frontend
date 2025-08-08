import api from "./api";
import axios from "axios";


// Crear capacitación individual (si en algún momento lo implementas)
export const createTraining = async (training) => {
    const response = await api.post("/api/training", training);
    return response.data;
};

// Obtener todas las capacitaciones
export const getAllTrainings = async () => {
    const response = await api.get("/api/training");
    return response.data;
};

export const getTrainingsByUserId = async (userIdFromParam) => {
    const userId = userIdFromParam || localStorage.getItem("userId");
    const token = localStorage.getItem("token");

    if (!userId || !token) throw new Error("Faltan userId o token");

    const response = await api.get(`/api/training/user/${userId}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    return response.data;
};

// Obtener capacitaciones por mes y año
export const getTrainingsByMonthAndYear = async (userId, month, year) => {
    const response = await api.get(`/api/training/filter`, {
        params: { userId, month, year },
    });
    return response.data;
};

// Subir archivo Excel con capacitaciones
export const uploadTrainingExcel = async (file, userId) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("userId", userId);

    const response = await api.post("/api/training/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
    });
    return response.data;
};

// Actualizar capacitación por ID
export const updateTraining = async (training) => {
    if (!training.id) throw new Error("Falta el ID de la capacitación para actualizar");
    const response = await api.put(`/api/training/${training.id}`, training);
    return response.data;
};

// Eliminar capacitación por ID
export const deleteTraining = async (id) => {
    const response = await api.delete(`/api/training/${id}`);
    return response.data;
};
