import api from "./api";


// Crear empleado
export const createEmployee = async (employee) => {
    const response = await api.post('/api/employees', employee);
    return response.data;
};

// Obtener todos los empleados
export const getAllEmployees = async () => {
    const response = await api.get('/api/employees');
    return response.data;
};

// Obtener un empleado por ID
export const getEmployeeById = async (id) => {
    const response = await api.get(`/employees/${id}`);
    return response.data;
};

// Actualizar un empleado
export const updateEmployee = async (id, employeeData) => {
    const response = await api.put(`/employees/${id}`, employeeData);
    return response.data;
};

// Eliminar un empleado
export const deleteEmployee = async (id) => {
    const response = await api.delete(`/employees/${id}`);
    return response.status === 204;
};

// Subir archivo Excel con empleados
export const uploadEmployeesExcel = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    // No pases headers, deja que Axios los maneje
    const response = await api.post("/api/employees/upload", formData, {timeout: 120000});
    return response.data.message; // ✅ ahora sí funcionará sin errores
};

// Descargar plantilla vacía
export const downloadEmployeeTemplate = async () => {
    const response = await api.get("/employees/download/template", {
        responseType: "blob",
    });
    return response;
};

// Descargar todos los empleados en Excel
export const downloadAllEmployeesExcel = async () => {
    const response = await api.get("/employees/download/all", {
        responseType: "blob",
    });
    return response;
};

// Obtener un empleado por número de empleado y año
export const getEmployeeByEmployeeNumberAndYear = async (employeeNumber, year) => {
    const response = await api.get(`/api/employees/byNumberAndYear`, {
        params: {
            employeeNumber: employeeNumber,
            year: year
        }
    });
    return response.data;
};
