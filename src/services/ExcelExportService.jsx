import api from "./api"; // Asumo que este es tu Axios instance configurada
import axios from "axios"; // Asegúrate de importar axios también si no lo hace tu 'api'

// ... (tus funciones existentes como createTraining, getAllTrainings, etc.)

// Descargar el reporte combinado de capacitaciones
export const downloadCombinedExcel = async () => {
    try {
        const response = await api.get("/api/excel/export-all", {
            responseType: "blob", // Importante: indica que esperas un archivo binario (blob)
        });

        // Crear un objeto URL para el blob y descargar el archivo
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = url;
        // Extraer el nombre del archivo del encabezado Content-Disposition
        const contentDisposition = response.headers["content-disposition"];
        let filename = "ReporteDeCapacitaciones.xlsx"; // Nombre por defecto
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
            if (filenameMatch && filenameMatch[1]) {
                filename = filenameMatch[1];
            }
        }
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url); // Liberar el objeto URL

        return { success: true, message: "Archivo descargado exitosamente" };
    } catch (error) {
        console.error("Error al descargar el Excel combinado:", error);
        throw error; // Propagar el error para manejarlo en el componente
    }
};

// Descargar el reporte anual de capacitaciones
export const downloadAnnualExcel = async (year) => {
    try {
        const response = await api.get(`/api/excel/export-annual`, {
            params: { year },
            responseType: "blob",
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = url;
        const contentDisposition = response.headers["content-disposition"];
        let filename = `Reporte_Capacitaciones_Anual_${year}.xlsx`;
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
            if (filenameMatch && filenameMatch[1]) {
                filename = filenameMatch[1];
            }
        }
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        return { success: true, message: "Archivo anual descargado exitosamente" };
    } catch (error) {
        console.error("Error al descargar el Excel anual:", error);
        throw error;
    }
};

// Descargar el reporte trimestral de capacitaciones
export const downloadQuarterlyExcel = async (year, quarter) => {
    try {
        const response = await api.get(`/api/excel/export-quarterly`, {
            params: { year, quarter },
            responseType: "blob",
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = url;
        const contentDisposition = response.headers["content-disposition"];
        let filename = `Reporte_Capacitaciones_Trimestral_T${quarter}_${year}.xlsx`;
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
            if (filenameMatch && filenameMatch[1]) {
                filename = filenameMatch[1];
            }
        }
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        return {
            success: true,
            message: "Archivo trimestral descargado exitosamente",
        };
    } catch (error) {
        console.error("Error al descargar el Excel trimestral:", error);
        throw error;
    }
};