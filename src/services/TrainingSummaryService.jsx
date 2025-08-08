import api from "./api";
import axios from "axios";

export const getTrainingsSummaryByUserId = async (userIdFromParam) => {
    const userId = userIdFromParam || localStorage.getItem("userId");
    const token = localStorage.getItem("token");

    if (!userId || !token) throw new Error("Faltan userId o token");

    const response = await api.get(`/api/summary/user/${userId}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    return response.data;
};

export const getAllTrainingsSummary = async () => {
    const response = await api.get("/api/summary");
    return response.data;
};
