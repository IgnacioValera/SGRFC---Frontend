import React, { useEffect, useState, useRef } from "react";
import { Modal, Box, Divider, Tooltip } from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import $ from "jquery";
import "datatables.net";
import "datatables.net-responsive";
import { BsChevronLeft, BsDownload } from 'react-icons/bs';

import {
    createEmployee,
    getAllEmployees,
    uploadEmployeesExcel,
} from "../../services/EmployeeService";
import AdminTopNavBar from "./AdminTopNavBar";
import YearSelector from "../RegionalUnit/YearSelector";

const employeeSchema = yup.object().shape({
    employeeNumber: yup.string()
        .required('El número de empleado es obligatorio')
        .matches(/^\d+$/, 'El número de empleado debe contener solo dígitos'),
    employeeName: yup.string()
        .required('El nombre es obligatorio')
        .matches(/^[A-Za-zÁÉÍÓÚÑñáéíóú\s]{3,50}$/, 'Solo letras y espacios (mín. 3, máx. 50)'),
    employeeRole: yup.string()
        .required('El puesto es obligatorio')
        .min(3, 'Debe tener al menos 3 caracteres'),
    employeeAssignment: yup.string()
        .required('La adscripción es obligatoria')
        .matches(/^[A-Za-z0-9\s.\-]+$/, 'Solo letras, números, espacios, guiones y puntos'),
    employeeWorkplace: yup.string()
        .required('El centro de trabajo es obligatorio')
        .matches(/^\d+$/, 'El centro de trabajo debe contener solo dígitos'),
    employeePosition: yup.number()
        .required('La plaza es obligatoria')
        .typeError('La plaza tiene que ser un número'),
    employeeLevel: yup.string()
        .required('El nivel es obligatorio')
        .matches(/^[a-zA-Z0-9]{1,6}$/, 'El nivel solo puede contener números y letras, con un máximo de 6 caracteres.')
        .max(6, 'El nivel no puede tener más de 6 caracteres.'),
    employeeType: yup.string()
        .required('El tipo de empleado es obligatorio')
        .matches(/^[A-Za-zÁÉÍÓÚÑñáéíóú\s]{3,50}$/, 'Solo letras y espacios (mín. 3, máx. 50)'),
    employeeRegionalUnit: yup.string()
        .required('La unidad regional es obligatoria')
        .oneOf(
            [
                "UNIDAD REGIONAL COATZACOALCOS",
                "UNIDAD REGIONAL CUERNAVACA",
                "UNIDAD REGIONAL ESTADO DE MEXICO",
                "UNIDAD REGIONAL HERMOSILLO MAZATLÁN",
                "UNIDAD REGIONAL OAXACA",
                "UNIDAD REGIONAL PUEBLA",
                "UNIDAD REGIONAL QUERÉTARO",
                "UNIDAD REGIONAL REYNOSA",
                "UNIDAD REGIONAL SALTILLO"
            ],
            'Selecciona una Unidad Regional válida'
        ),
    employeeGender: yup.string()
        .required('El género es obligatorio')
        .oneOf(['Masculino', 'Femenino', 'Otro'], 'Debe ser Masculino, Femenino u Otro'),
    employeeAge: yup.number()
        .typeError('La edad debe ser un número')
        .required('La edad es obligatoria')
        .min(18, 'Edad mínima 18 años')
        .max(99, 'Edad máxima 99 años')
        .integer('La edad debe ser un número entero'),
    employeeCurp: yup.string()
        .required('La CURP es obligatoria')
        .matches(/^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/, 'CURP inválida'),
});
// --- FIN employeeSchema ---

export default function EmployeeManagement() {
    const currentYear = new Date().getFullYear();
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [employees, setEmployees] = useState([]);
    const [openCreateModal, setOpenCreateModal] = useState(false);
    const [openUploadModal, setOpenUploadModal] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadMessage, setUploadMessage] = useState("");
    const [excelFile, setExcelFile] = useState(null);
    const [createError, setCreateError] = useState("");
    const [createSuccessMessage, setCreateSuccessMessage] = useState("");
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [tableHeaders, setTableHeaders] = useState([]);

    const [tableKey, setTableKey] = useState(0);

    // Lógica para determinar si el año seleccionado es el actual
    const isCurrentYearSelected = selectedYear === currentYear;
    const isDisabled = !isCurrentYearSelected;

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(employeeSchema),
        mode: "onChange",
    });

    const handleOpenCreate = () => {
        setCreateError("");
        setCreateSuccessMessage("");
        setOpenCreateModal(true);
    };

    const handleCloseCreate = () => {
        setOpenCreateModal(false);
        reset();
        setCreateError("");
        setCreateSuccessMessage("");
    };

    const handleOpenUpload = () => setOpenUploadModal(true);
    const handleCloseUpload = () => {
        if (!uploading) {
            setOpenUploadModal(false);
            setUploadMessage("");
            setExcelFile(null);
        }
    };

    // --- BLOQUE fetchEmployees REVISADO ---
    const fetchEmployees = async () => {
        setLoadingEmployees(true);
        setTableHeaders([]); // Limpiar encabezados al inicio de la carga para evitar inconsistencias
        setEmployees([]); // Limpiar empleados también para asegurar un estado limpio
        setTableKey(prevKey => prevKey + 1); // Incrementar la clave para forzar el re-montaje

        try {
            const data = await getAllEmployees();

            const keys = data.length > 0 ? Object.keys(data[0]) : [
                "employeeNumber", "employeeName", "employeeRole", "employeeAssignment",
                "employeeWorkplace", "employeePosition", "employeeLevel", "employeeType",
                "employeeRegionalUnit", "employeeGender", "employeeAge", "employeeCurp"
            ];
            const excluded = ['_id', 'id', 'registrationYear', '__v', '_class'];
            const filteredHeaders = keys.filter(k => !excluded.includes(k));

            setTableHeaders(filteredHeaders); // Establecer los encabezados
            setEmployees(data); // Luego establecer los empleados

        } catch (e) {
            console.error("Error al obtener empleados:", e);
            setEmployees([]);
            setTableHeaders([]); // Asegurar que los encabezados también se reseteen en caso de error
        } finally {
            setLoadingEmployees(false);
        }
    };

    useEffect(() => {
        fetchEmployees();
    }, []);

    const tableRef = useRef(null);
    const dataTableInstance = useRef(null);
    const headerTranslations = {
        employeeName: "Nombre", employeeGender: "Sexo", employeeCurp: "CURP",
        employeePosition: "Plaza", employeeRole: "Puesto", employeeAssignment: "Adscripción",
        employeeWorkplace: "Centro de Trabajo", employeeLevel: "Nivel", employeeType: "Tipo",
        employeeRegionalUnit: "Unidad Regional", employeeAge: "Edad", employeeNumber: "Número",
    };

    const employeeDetailTranslations = {
        employeeNumber: "Número del empleado",
        employeeName: "Nombre Completo del Empleado", // ¡Cambia este placeholder!
        employeeRole: "Puesto del Empleado",
        employeeAssignment: "Adscripción del Empleado",
        employeeWorkplace: "Centro de Trabajo",
        employeePosition: "Número de Plaza",
        employeeLevel: "Nivel del Puesto",
        employeeType: "Tipo de Empleado (Base, Contrato, etc.)",
        employeeRegionalUnit: "Unidad Regional",
        employeeGender: "Género del Empleado",
        employeeAge: "Edad del Empleado",
        employeeCurp: "CURP del Empleado",
    };

    useEffect(() => {
        const cleanupDataTable = () => {
            if (dataTableInstance.current) {
                if ($.fn.DataTable.isDataTable(tableRef.current)) {
                    dataTableInstance.current.destroy();
                }
                dataTableInstance.current = null;
            }
        };

        if (!tableRef.current || tableHeaders.length === 0 || loadingEmployees) {
            cleanupDataTable();
            return;
        }

        const filteredEmployees = employees.filter(emp => emp.registrationYear === selectedYear);

        const dtColumns = tableHeaders.map(header => ({
            title: headerTranslations[header] || header,
            data: header,
            defaultContent: '',
            ...(header === 'employeeGender' && {
                render: function (data, type) {
                    if (type === 'display' || type === 'filter') {
                        const d = (data || '').toLowerCase();
                        if (["masculino", "male", "hombre"].includes(d)) return "H";
                        if (["femenino", "female", "mujer"].includes(d)) return "M";
                    }
                    return data;
                }
            })
        }));

        dataTableInstance.current = $(tableRef.current).DataTable({
            data: filteredEmployees,
            columns: dtColumns,
            searching: true, paging: true, info: true, ordering: true,
            responsive: false, pageLength: 25,
            destroy: true, // Esto es más una medida de seguridad, la limpieza explícita es mejor
            language: {
                search: "Buscar:", lengthMenu: "Mostrar _MENU_ entradas",
                info: "Mostrando _START_ a _END_ de _TOTAL_ entradas",
                infoEmpty: "Mostrando 0 a 0 de 0 entradas",
                infoFiltered: "(filtrado de _MAX_ entradas totales)",
                paginate: { first: "Primero", last: "Último", next: "Siguiente", previous: "Anterior" },
                zeroRecords: "No se encontraron registros coincidentes",
                emptyTable: "No hay registros disponibles para este año",
                loadingRecords: "Cargando...", processing: "Procesando..."
            }
        });

        return cleanupDataTable;

    }, [employees, selectedYear, tableHeaders, loadingEmployees, tableKey]);

    const onSubmit = async (data) => {
        setCreateError("");
        setCreateSuccessMessage("");
        try {
            await createEmployee(data);
            setCreateSuccessMessage("¡Empleado creado exitosamente!");
            setTimeout(() => {
                fetchEmployees();
                handleCloseCreate();
            }, 2000);
        } catch (e) {
            console.error("Error al crear empleado:", e);
            let errorMessage = "Error al crear empleado. Inténtalo de nuevo.";

            if (e.response) {
                const status = e.response.status;
                const responseData = e.response.data;

                if (status === 403) {
                    if (responseData && responseData.message &&
                        (responseData.message.includes('duplicate key error') || responseData.message.includes('ya existe'))) {
                        errorMessage = `Error: El número de empleado ${data.employeeNumber} ya está registrado.`;
                    } else if (responseData && typeof responseData === 'string') {
                        errorMessage = responseData;
                    } else {
                        errorMessage = `Acceso denegado o número de empleado duplicado.`;
                    }
                } else if (responseData && responseData.message) {
                    errorMessage = responseData.message;
                } else if (typeof responseData === 'string') {
                    errorMessage = responseData;
                } else if (status) {
                    errorMessage = `Error ${status}: ${e.response.statusText || "Hubo un problema."}`;
                }
            } else if (e.request) {
                errorMessage = "No se pudo conectar con el servidor. Verifica tu conexión a internet.";
            } else {
                errorMessage = e.message || "Error desconocido al procesar la solicitud.";
            }

            setCreateError(errorMessage);
        }
    };

    const handleUploadExcel = async () => {
        if (!excelFile) return;
        setUploading(true);
        setUploadMessage("");
        try {
            const msg = await uploadEmployeesExcel(excelFile);
            setUploadMessage(msg);
            setTimeout(() => {
                fetchEmployees();
            }, 1000); // Pequeño retraso de 1 segundo
            setExcelFile(null);
        } catch (e) {
            console.error("Error al subir archivo:", e);
            setUploadMessage("Error al subir el archivo. " + (e.response?.data?.message || e.message || ""));
        } finally {
            setUploading(false);
        }
    };

    return (
        <div>
            <AdminTopNavBar />

            <div className="container-fluid px-0">
                <div className="d-flex container-top flex-md-row justify-content-between align-items-start align-items-md-center px-2 gap-3">
                    <YearSelector selectedYear={selectedYear} onYearSelect={setSelectedYear} />
                    <div className="d-flex flex-column flex-sm-row gap-2">
                        <Tooltip title={isDisabled ? "Solo se pueden crear empleados para el año actual" : "Crear nuevo empleado"}>
                            <span>
                                <button className="btn btn-success" onClick={handleOpenCreate} disabled={isDisabled}>Crear empleado</button>
                            </span>
                        </Tooltip>
                        <Tooltip title={isDisabled ? "Solo se pueden subir archivos para el año actual" : "Subir archivo Excel con empleados"}>
                            <span>
                                <button className="btn btn-primary hide-on-small" onClick={handleOpenUpload} disabled={isDisabled}>Subir archivo Excel</button>
                            </span>
                        </Tooltip>
                    </div>
                </div>

                <Modal open={openCreateModal} onClose={handleCloseCreate}>
                    <Box sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: { xs: '95%', sm: '80%', md: '70%', lg: '60%' }, // Ancho responsivo
                        maxWidth: 800, // Ancho máximo para pantallas muy grandes
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        boxShadow: 24,
                        p: { xs: 2, sm: 3, md: 4 }, // Padding responsivo
                        maxHeight: '90vh', // Altura máxima para evitar desbordamiento
                        overflowY: 'auto' // Scroll si el contenido es muy largo
                    }}>
                        <h2>Crear Empleado</h2>
                        <Divider sx={{ mb: 2 }} />
                        {createError && (
                            <div className="alert alert-danger" role="alert">
                                {createError}
                            </div>
                        )}
                        {createSuccessMessage && (
                            <div className="alert alert-success" role="alert">
                                {createSuccessMessage}
                            </div>
                        )}
                        <form onSubmit={handleSubmit(onSubmit)}>
                            {/* Contenedor de filas para los inputs */}
                            <div className="row">
                                {Object.keys(employeeSchema.fields).map((key) => {
                                    let inputType = 'text';
                                    if (key === 'employeeAge' || key === 'employeePosition' || key === 'employeeNumber') { // Asumiendo employeeNumber también es numérico
                                        inputType = 'number';
                                    }

                                    let colClass = 'col-12 col-md-6 mb-2'; // Dos columnas en md+

                                    // Usamos un div que actúa como columna para cada input/select
                                    return (
                                        <div key={key} className={colClass}>
                                            <label htmlFor={key} className="form-label">
                                                {headerTranslations[key] || key} {/* Usa tus traducciones si existen, si no, usa la clave directamente */}
                                            </label>
                                            {/* Lógica para los selects */}
                                            {key === 'employeeGender' ? (
                                                <select
                                                    id={key}
                                                    {...register(key)}
                                                    className={`form-select ${errors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona el Género</option>
                                                    <option value="Masculino">Masculino</option>
                                                    <option value="Femenino">Femenino</option>
                                                    <option value="Otro">Otro</option>
                                                </select>
                                            ) : key === 'employeeRegionalUnit' ? (
                                                <select
                                                    id={key}
                                                    {...register(key)}
                                                    className={`form-select ${errors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona la Unidad Regional</option>
                                                    <option value="UNIDAD REGIONAL COATZACOALCOS">Unidad Regional Coatzacoalcos</option>
                                                    <option value="UNIDAD REGIONAL CUERNAVACA">Unidad Regional Cuernavaca</option>
                                                    <option value="UNIDAD REGIONAL ESTADO DE MEXICO">Unidad Regional Estado de México</option>
                                                    <option value="UNIDAD REGIONAL HERMOSILLO MAZATLÁN">Unidad Regional Hermosillo Mazatlán</option>
                                                    <option value="UNIDAD REGIONAL OAXACA">Unidad Regional Oaxaca</option>
                                                    <option value="UNIDAD REGIONAL PUEBLA">Unidad Regional Puebla</option>
                                                    <option value="UNIDAD REGIONAL QUERÉTARO">Unidad Regional Querétaro</option>
                                                    <option value="UNIDAD REGIONAL REYNOSA">Unidad Regional Reynosa</option>
                                                    <option value="UNIDAD REGIONAL SALTILLO">Unidad Regional Saltillo</option>
                                                </select>
                                            ) : ( // Campos de input de texto/número
                                                <input
                                                    id={key}
                                                    type={inputType}
                                                    {...register(key)}
                                                    placeholder={employeeDetailTranslations[key] || key}
                                                    className={`form-control ${errors[key] ? 'is-invalid' : ''}`}
                                                />
                                            )}
                                            {errors[key] && <div className="invalid-feedback">{errors[key].message}</div>}
                                        </div>
                                    );
                                })}
                            </div> {/* Cierre del div.row */}

                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
                                <button type="button" className="btn btn-secondary" onClick={handleCloseCreate}>Cancelar</button>
                                <button type="submit" className="btn btn-success" disabled={!!createSuccessMessage}>Guardar</button>
                            </Box>
                        </form>
                    </Box>
                </Modal>

                <Modal open={openUploadModal} onClose={handleCloseUpload}>
                    <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 400, bgcolor: 'background.paper', borderRadius: 2, boxShadow: 24, p: 4 }}>
                        <h2>Subir archivo Excel</h2>
                        <Divider sx={{ mb: 2 }} />
                        <input type="file" accept=".xlsx, .xls" onChange={(e) => setExcelFile(e.target.files[0])} disabled={uploading} className="form-control" />
                        <p className="form-text text-muted mt-1">
                            Utiliza la plantilla para evitar errores en la carga.
                        </p>
                        {uploading && (<Box sx={{ mt: 2, textAlign: 'center' }}><div className="spinner-border text-primary" role="status"></div><p>Subiendo archivo...</p></Box>)}
                        {uploadMessage && <div className="alert alert-info mt-2">{uploadMessage}</div>}
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
                            <button
                                className="btn btn-success"
                                disabled={uploading}
                                onClick={() => {
                                    const link = document.createElement('a');
                                    link.href = '/Base de Datos Capacitación CAPUFE (EJEMPLO).xlsx';
                                    link.download = 'Base de Datos Capacitación CAPUFE (EJEMPLO).xlsx';
                                    document.body.appendChild(link); // Good practice for compatibility
                                    link.click();
                                    document.body.removeChild(link); // Clean up
                                }}
                                title="Plantilla" // Add this line for the mouseover text
                            >
                                <BsDownload />
                            </button>
                            <button className="btn btn-secondary" onClick={handleCloseUpload} disabled={uploading}>Cancelar</button>
                            <button className="btn btn-primary" onClick={handleUploadExcel} disabled={uploading || !excelFile}>Subir</button>
                        </Box>
                    </Box>
                </Modal>

                {/* --- CONTENEDOR DE LA TABLA CON SCROLL --- */}
                {loadingEmployees ? (
                    <div className="d-flex justify-content-center align-items-center py-3">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Cargando empleados...</span>
                        </div>
                        <span className="ms-2">Cargando empleados...</span>
                    </div>
                ) : (
                    <div key={`table-wrapper-${tableKey}`} className="table-responsive" style={{
                        maxHeight: 'calc(100vh - 160px)',
                        overflowY: 'auto',
                        position: "relative"
                    }}>
                        <table ref={tableRef} className="display responsive nowrap" style={{ width: "100%" }}>
                            <thead>
                                <tr>
                                    {tableHeaders.length > 0 ? (
                                        tableHeaders.map(h => <th key={h}>{headerTranslations[h] || h}</th>)
                                    ) : (
                                        <th>Cargando...</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody></tbody>
                        </table>
                        {/* Mensaje si no hay datos filtrados para el año seleccionado */}
                        {tableHeaders.length > 0 && employees.filter(emp => emp.registrationYear === selectedYear).length === 0 && (
                            <div className="text-center py-3">
                                No hay registros disponibles para el año {selectedYear}.
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}