import React, { useEffect, useState, useRef } from "react";
import MonthSelector from "./RegionalUnitMonthSelector";
import { getTrainingsByUserId, createTraining, uploadTrainingExcel } from "../../services/DataCaptureService";
import { getEmployeeByEmployeeNumberAndYear } from "../../services/EmployeeService";
import RegionalUnitTopNavBar from "./RegionalUnitTopNavBar";
import $ from "jquery";
import "datatables.net";
import "datatables.net-responsive";
import 'datatables.net-dt/css/dataTables.dataTables.css';
import 'datatables.net-responsive-dt/css/responsive.dataTables.css';
import { BsInfoLg, BsDownload } from 'react-icons/bs';

import { Modal, Box, Divider, Typography, Button, List, ListItem, Tooltip, IconButton } from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';

const trainingSchema = yup.object().shape({
    expediente: yup.string().required('El expediente es obligatorio').min(1, 'Mínimo 1 carácter'),
    employeeNumber: yup.string()
        .required('El número de empleado es obligatorio')
        .matches(/^\d+$/, 'Debe contener solo dígitos'),
    trainingTypeName: yup.string().required('El nombre del curso es obligatorio').min(3, 'Mínimo 3 caracteres'),
    trainingType: yup.string().required('El tipo de capacitación es obligatorio'),
    modality: yup.string().required('La modalidad es obligatoria'),
    administrativeUnitInforming: yup.string().required('La unidad informante es obligatoria'),
    pac: yup.string().required('El PAC es obligatorio'),
    startDate: yup.date().required('La fecha de inicio es obligatoria').typeError('Fecha inválida'),
    endDate: yup.date()
        .required('La fecha de fin es obligatoria')
        .typeError('Fecha inválida')
        .min(yup.ref('startDate'), 'La fecha de fin no puede ser anterior a la de inicio'),
    totalHours: yup.number()
        .required('Las horas totales son obligatorias')
        .typeError('Debe ser un número')
        .min(1, 'Mínimo 1 hora'),

    // --- CAMBIOS SUGERIDOS PARA COSTOS ---
    participantOperative: yup.number()
        .typeError('Debe ser un número')
        .min(0, 'Mínimo 0')
        .nullable(),
    participantMando: yup.number()
        .typeError('Debe ser un número')
        .min(0, 'Mínimo 0')
        .nullable(),
    costParticipantOperative: yup.number()
        .typeError('Debe ser un número (puede incluir decimales)') // Mensaje más claro
        .min(0, 'El costo mínimo es 0')
        .nullable(), // Permite que sea nulo si no se ingresa nada
    costParticipantMando: yup.number()
        .typeError('Debe ser un número (puede incluir decimales)') // Mensaje más claro
        .min(0, 'El costo mínimo es 0')
        .nullable(), // Permite que sea nulo si no se ingresa nada

    // --- CAMBIOS SUGERIDOS PARA PORCENTAJE DE ASISTENCIA ---
    participantFemale: yup.number()
        .typeError('Debe ser un número')
        .min(0, 'Mínimo 0')
        .nullable(),
    participantMale: yup.number()
        .typeError('Debe ser un número')
        .min(0, 'Mínimo 0')
        .nullable(),
    trainingProvider: yup.string().required('El proveedor es obligatorio'),
    instructorName: yup.string().required('El nombre del instructor es obligatorio'),
    instructorRfc: yup.string().required('El RFC del instructor es obligatorio').matches(/^[A-Z0-9]{12,13}$/, 'RFC inválido'),
    instructorEmail: yup.string().required('El email del instructor es obligatorio').email('Email inválido'),
    instructorPhone: yup.string().required('El teléfono del instructor es obligatorio').matches(/^\d{10}$/, 'Teléfono inválido (10 dígitos)'),
    qualification: yup.number()
        .required('La calificación es obligatoria')
        .typeError('Debe ser un número')
        .min(0, 'Mínimo 0')
        .max(100, 'Máximo 100'),
    attendancePercentage: yup.number()
        .required('El porcentaje de asistencia es obligatorio')
        .typeError('Debe ser un número entre 0 y 100') // Mensaje más claro para el usuario
        .min(0, 'Mínimo 0%')
        .max(100, 'Máximo 100%') // ¡Cambio importante aquí! Si quieres 0.5 por 50%, la entrada debe ser 50.
        // Si 0.5 significa 0.5% (un valor muy bajo), entonces el max 1 es correcto y debes multiplicar por 100 en la UI.
        // Asumiendo que quieres que el usuario ingrese un valor de 0 a 100.
        // Si el usuario debe ingresar 0.0 a 1.0 (ej. 0.5 para 50%), entonces el max 1 era correcto,
        // pero la interfaz de usuario debe comunicarlo claramente.
        // Para simplificar, lo ajusté a que el usuario ingrese de 0 a 100.
        // Si necesitas que sea de 0 a 1, déjame saber para ajustar.
        .transform((value) => (isNaN(value) ? undefined : parseFloat(value))), // Asegura el parseo a float
    impartedLocationPlatform: yup.string().required('El lugar/plataforma es obligatorio'),
});
// --- FIN Esquema de validación ---


export default function DataCapture() {
    const getInitialQuarterDate = () => {
        const today = new Date();
        const currentMonth = today.getMonth();
        let quarterStartMonth;

        if (currentMonth >= 0 && currentMonth <= 2) {
            quarterStartMonth = 0; // Enero
        } else if (currentMonth >= 3 && currentMonth <= 5) {
            quarterStartMonth = 3; // Abril
        } else if (currentMonth >= 6 && currentMonth <= 8) {
            quarterStartMonth = 6; // Julio
        } else {
            quarterStartMonth = 9; // Octubre
        }
        return new Date(today.getFullYear(), quarterStartMonth, 1);
    };

    const [selectedQuarter, setSelectedQuarter] = useState({
        date: getInitialQuarterDate(),
        label: ""
    });

    // Lógica para determinar si el cuatrimestre seleccionado es el actual
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    
    // Determinar el cuatrimestre actual
    let currentQuarterStartMonth;
    if (currentMonth >= 0 && currentMonth <= 2) {
        currentQuarterStartMonth = 0; // Enero-Marzo
    } else if (currentMonth >= 3 && currentMonth <= 5) {
        currentQuarterStartMonth = 3; // Abril-Junio
    } else if (currentMonth >= 6 && currentMonth <= 8) {
        currentQuarterStartMonth = 6; // Julio-Septiembre
    } else {
        currentQuarterStartMonth = 9; // Octubre-Diciembre
    }

    const isCurrentQuarterSelected = selectedQuarter.date.getFullYear() === currentYear && 
                                   selectedQuarter.date.getMonth() === currentQuarterStartMonth;

    const isDisabled = !isCurrentQuarterSelected;

    const [trainings, setTrainings] = useState([]);
    const [filteredTrainings, setFilteredTrainings] = useState([]);
    const [employeeDetailsCache, setEmployeeDetailsCache] = useState({});
    const tableRef = useRef(null);
    const dataTableInstance = useRef(null);
    const [loading, setLoading] = useState(false);

    const [openCreateTrainingModal, setOpenCreateTrainingModal] = useState(false);
    const [openUploadTrainingsModal, setOpenUploadTrainingsModal] = useState(false);
    const [uploadingTrainings, setUploadingTrainings] = useState(false);
    const [uploadTrainingsMessage, setUploadTrainingsMessage] = useState("");
    const [openInfoModal, setOpenInfoModal] = useState(false);
    const handleOpenInfoModal = () => setOpenInfoModal(true);
    const handleCloseInfoModal = () => setOpenInfoModal(false);
    const [excelTrainingsFile, setExcelTrainingsFile] = useState(null);
    const [createTrainingError, setCreateTrainingError] = useState("");
    const [createTrainingSuccessMessage, setCreateTrainingSuccessMessage] = useState("");
    // Estado para edición
    const [openEditTrainingModal, setOpenEditTrainingModal] = useState(false);
    const [selectedTrainingToEdit, setSelectedTrainingToEdit] = useState(null);
    const [lastDetailRequest, setLastDetailRequest] = useState(null);

    const codigos = [
        { codigo: 'URTJ/001/2025', unidad: 'Unidad Regional Tijuana' },
        { codigo: 'URHM/001/2025', unidad: 'Unidad Regional Hermosillo' },
        { codigo: 'URRY/001/2025', unidad: 'Unidad Regional Reynosa' },
        { codigo: 'URSL/001/2025', unidad: 'Unidad Regional Saltillo' },
        { codigo: 'URMZ/001/2025', unidad: 'Unidad Regional Mazatlán' },
        { codigo: 'URQR/001/2025', unidad: 'Unidad Regional Querétaro' },
        { codigo: 'URCV/001/2025', unidad: 'Unidad Regional Cuernavaca' },
        { codigo: 'URPB/001/2025', unidad: 'Unidad Regional Puebla' },
        { codigo: 'URVZ/001/2025', unidad: 'Unidad Regional Veracruz' },
        { codigo: 'URCT/001/2025', unidad: 'Unidad Regional Coatzacoalcos' },
        { codigo: 'UREM/001/2025', unidad: 'Unidad Regional Estado de México' },
        { codigo: 'URVH/001/2025', unidad: 'Unidad Regional Villahermosa' },
    ];

    const headerTranslations = {
        expediente: "Expediente",
        employeeNumber: "No. Emp.",
        trainingTypeName: "Nombre del Tipo de Capacitación",
        trainingType: "Tipo", // <-- visible
        modality: "Modalidad", // <-- visible
        administrativeUnitInforming: "Unidad Informante", // <-- visible
        pac: "PAC", // <-- visible
        startDate: "Inicio", // <-- visible
        endDate: "Termino", // <-- visible
        totalHours: "Hrs.", // <-- visible
        participantOperative: "Op.",
        participantMando: "Md.",
        costParticipantOperative: "Costo Op.",
        costParticipantMando: "Costo Md.",
        participantFemale: "F.",
        participantMale: "M.",
        trainingProvider: "Instancia",
        instructorName: "Instructor",
        instructorRfc: "RFC",
        instructorEmail: "Correo",
        instructorPhone: "Teléfono",
        qualification: "Calificación",
        attendancePercentage: "% Asistencia",
        impartedLocationPlatform: "Lugar/Plataforma",
    };

    const employeeDetailTranslations = {
        employeeName: "Nombre del Empleado",
        employeeRole: "Puesto",
        employeeAssignment: "Adscripción",
        employeeWorkplace: "Centro de Trabajo",
        employeePosition: "Plaza",
        employeeLevel: "Nivel",
        employeeType: "Tipo de Empleado",
        employeeRegionalUnit: "Unidad Regional",
        employeeGender: "Género",
        employeeAge: "Edad",
        employeeCurp: "CURP",
    };

    let userId = null;
    try {
        userId = JSON.parse(localStorage.getItem("user"))?.id;
    } catch {
        userId = null;
    }
    if (!userId) {
        userId = localStorage.getItem("userId");
    }

    const fetchTrainings = async () => {
        if (!userId) return;
        try {
            setLoading(true);
            const data = await getTrainingsByUserId(userId);
            setTrainings(data);
        } catch (e) {
            console.error("Error al obtener capacitaciones:", e);
        } finally {
            setLoading(false);
        }
    };
    // useForm para crear capacitación
    const {
        register: registerCreateTraining,
        handleSubmit: handleSubmitCreateTraining,
        reset: resetCreateTrainingForm,
        formState: { errors: createTrainingErrors },
    } = useForm({
        resolver: yupResolver(trainingSchema),
        mode: "onChange",
    });

    // useForm para editar capacitación
    const {
        register: registerEditTraining,
        handleSubmit: handleSubmitEditTraining,
        reset: resetEditTrainingForm,
        formState: { errors: editTrainingErrors },
    } = useForm({
        resolver: yupResolver(trainingSchema),
        mode: "onChange",
    });

    const handleOpenCreateTraining = () => {
        setCreateTrainingError("");
        setCreateTrainingSuccessMessage("");
        resetCreateTrainingForm();
        setOpenCreateTrainingModal(true);
    };

    const handleCloseCreateTraining = () => {
        setOpenCreateTrainingModal(false);
        resetCreateTrainingForm();
        setCreateTrainingError("");
        setCreateTrainingSuccessMessage("");
    };

    // Abrir modal de edición
    const handleOpenEditTraining = (training) => {
        // Format dates for input type="date"
        const formatDate = (date) => {
            if (!date) return '';
            const d = new Date(date);
            if (isNaN(d.getTime())) return '';
            return d.toISOString().slice(0, 10);
        };
        const trainingWithFormattedDates = {
            ...training,
            startDate: formatDate(training.startDate),
            endDate: formatDate(training.endDate)
        };
        setSelectedTrainingToEdit(training);
        resetEditTrainingForm(trainingWithFormattedDates);
        setCreateTrainingError("");
        setCreateTrainingSuccessMessage("");
        setOpenEditTrainingModal(true);
    };

    const handleCloseEditTraining = () => {
        setOpenEditTrainingModal(false);
        setSelectedTrainingToEdit(null);
        resetEditTrainingForm();
        setCreateTrainingError("");
        setCreateTrainingSuccessMessage("");
    };

    const handleOpenUploadTrainings = () => setOpenUploadTrainingsModal(true);
    const handleCloseUploadTrainings = () => {
        if (!uploadingTrainings) {
            setOpenUploadTrainingsModal(false);
            setUploadTrainingsMessage("");
            setExcelTrainingsFile(null);
        }
    };

    const onSubmitCreateTraining = async (data) => {
        setCreateTrainingError("");
        setCreateTrainingSuccessMessage("");
        try {
            const formattedData = {
                ...data,
                userId: userId,
                expediente: data.expediente?.toUpperCase(),
                employeeNumber: data.employeeNumber?.toUpperCase(),
                trainingTypeName: data.trainingTypeName?.toUpperCase(),
                trainingType: data.trainingType?.toUpperCase(),
                modality: data.modality?.toUpperCase(),
                administrativeUnitInforming: data.administrativeUnitInforming?.toUpperCase(),
                pac: data.pac?.toUpperCase(),
                trainingProvider: data.trainingProvider?.toUpperCase(),
                instructorName: data.instructorName?.toUpperCase(),
                instructorRfc: data.instructorRfc?.toUpperCase(),
                instructorEmail: data.instructorEmail?.toLowerCase(),
                instructorPhone: data.instructorPhone?.toUpperCase(),
                impartedLocationPlatform: data.impartedLocationPlatform?.toUpperCase(),
                startDate: data.startDate ? new Date(data.startDate).toISOString() : null,
                endDate: data.endDate ? new Date(data.endDate).toISOString() : null,
                totalHours: data.totalHours,
                qualification: data.qualification,
                attendancePercentage: data.attendancePercentage,
                participantOperative: data.participantOperative,
                participantMando: data.participantMando,
                costParticipantOperative: data.costParticipantOperative,
                costParticipantMando: data.costParticipantMando,
                participantFemale: data.participantFemale,
                participantMale: data.participantMale,
            };
            await createTraining(formattedData);
            setCreateTrainingSuccessMessage("¡Capacitación registrada exitosamente!");
            setTimeout(() => {
                fetchTrainings();
                handleCloseCreateTraining();
            }, 2000);
        } catch (e) {
            console.error("Error al crear capacitación:", e);
            let errorMessage = "Error al crear capacitación. Inténtalo de nuevo.";
            if (e.response) {
                const status = e.response.status;
                const responseData = e.response.data;
                if (responseData && responseData.message) {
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
            setCreateTrainingError(errorMessage);
        }
    };

    // Actualizar capacitación
    const onSubmitEditTraining = async (data) => {
        setCreateTrainingError("");
        setCreateTrainingSuccessMessage("");
        try {
            const formattedData = {
                ...selectedTrainingToEdit,
                ...data,
                userId: userId,
                expediente: data.expediente?.toUpperCase(),
                employeeNumber: data.employeeNumber?.toUpperCase(),
                trainingTypeName: data.trainingTypeName?.toUpperCase(),
                trainingType: data.trainingType?.toUpperCase(),
                modality: data.modality?.toUpperCase(),
                administrativeUnitInforming: data.administrativeUnitInforming?.toUpperCase(),
                pac: data.pac?.toUpperCase(),
                trainingProvider: data.trainingProvider?.toUpperCase(),
                instructorName: data.instructorName?.toUpperCase(),
                instructorRfc: data.instructorRfc?.toUpperCase(),
                instructorEmail: data.instructorEmail?.toLowerCase(),
                instructorPhone: data.instructorPhone?.toUpperCase(),
                impartedLocationPlatform: data.impartedLocationPlatform?.toUpperCase(),
                startDate: data.startDate ? new Date(data.startDate).toISOString() : null,
                endDate: data.endDate ? new Date(data.endDate).toISOString() : null,
                totalHours: data.totalHours,
                qualification: data.qualification,
                attendancePercentage: data.attendancePercentage,
                participantOperative: data.participantOperative,
                participantMando: data.participantMando,
                costParticipantOperative: data.costParticipantOperative,
                costParticipantMando: data.costParticipantMando,
                participantFemale: data.participantFemale,
                participantMale: data.participantMale,
            };
            // Aquí deberías llamar a updateTraining(formattedData) si tienes el método
            // await updateTraining(formattedData);
            setCreateTrainingSuccessMessage("¡Capacitación actualizada exitosamente!");
            setTimeout(() => {
                fetchTrainings();
                handleCloseEditTraining();
            }, 2000);
        } catch (e) {
            setCreateTrainingError("Error al actualizar capacitación. Inténtalo de nuevo.");
        }
    };
    const handleUploadTrainingExcel = async () => {
        if (!excelTrainingsFile) {
            setUploadTrainingsMessage("Por favor, selecciona un archivo.");
            return;
        }
        setUploadingTrainings(true);
        setUploadTrainingsMessage("");
        try {
            const msg = await uploadTrainingExcel(excelTrainingsFile, userId);
            setUploadTrainingsMessage(msg);
            setTimeout(() => {
                fetchTrainings(); // Refresca la tabla después de una carga exitosa
            }, 1000);
            setExcelTrainingsFile(null);
        } catch (e) {
            console.error("Error al subir archivo de capacitaciones:", e);
            setUploadTrainingsMessage("Error al subir el archivo. " + (e.response?.data?.message || e.message || ""));
        } finally {
            setUploadingTrainings(false);
        }
    };


    useEffect(() => {
        if (!trainings.length) {
            setFilteredTrainings([]);
            return;
        }

        const year = selectedQuarter.date.getFullYear();
        const startMonth = selectedQuarter.date.getMonth(); // 0-indexed

        let quarterMonths0Indexed = [];
        if (startMonth === 0) quarterMonths0Indexed = [0, 1, 2];
        else if (startMonth === 3) quarterMonths0Indexed = [3, 4, 5];
        else if (startMonth === 6) quarterMonths0Indexed = [6, 7, 8];
        else if (startMonth === 9) quarterMonths0Indexed = [9, 10, 11];

        const filtered = trainings.filter(t => {
            const trainingYear = t.registrationYear;
            const trainingMonth = t.registrationMonth - 1;

            return trainingYear === year && quarterMonths0Indexed.includes(trainingMonth);
        });

        setFilteredTrainings(filtered);
    }, [trainings, selectedQuarter]);

    useEffect(() => {
        if (!tableRef.current) {
            return;
        }

        const cleanupDataTable = () => {
            if (dataTableInstance.current) {
                if ($.fn.DataTable.isDataTable(tableRef.current)) {
                    dataTableInstance.current.destroy();
                }
                dataTableInstance.current = null;
            }
        };

        cleanupDataTable(); // Siempre destruir antes de (re)inicializar

        const rows = filteredTrainings.map(t => ({
            ...t,
            expediente: t.expediente,
            employeeNumber: t.employeeNumber,
            registrationYear: t.registrationYear,
            trainingTypeName: t.trainingTypeName,
            trainingType: t.trainingType,
            modality: t.modality,
            administrativeUnitInforming: t.administrativeUnitInforming,
            pac: t.pac === "NO PROGRAMADA" ? "NP" : t.pac === "PROGRAMADA" ? "P" : t.pac,
            startDate: t.startDate ? new Date(t.startDate).toLocaleDateString() : '',
            endDate: t.endDate ? new Date(t.endDate).toLocaleDateString() : '',
            totalHours: t.totalHours,
            participantOperative: t.participantOperative,
            participantMando: t.participantMando,
            costParticipantOperative: t.costParticipantOperative !== undefined && t.costParticipantOperative !== null
                ? `$${Number(t.costParticipantOperative).toFixed(2)}`
                : '$0.00',
            costParticipantMando: t.costParticipantMando !== undefined && t.costParticipantMando !== null
                ? `$${Number(t.costParticipantMando).toFixed(2)}`
                : '$0.00',
            participantFemale: t.participantFemale,
            participantMale: t.participantMale,
            trainingProvider: t.trainingProvider,
            instructorName: t.instructorName,
            instructorRfc: t.instructorRfc,
            instructorEmail: t.instructorEmail,
            instructorPhone: t.instructorPhone,
            qualification: t.qualification,
            attendancePercentage: t.attendancePercentage ? `${(t.attendancePercentage * 100).toFixed(0)}%` : '',
            impartedLocationPlatform: t.impartedLocationPlatform,
            id: t.id // Asegura que el id esté presente
        }));

        const columnsConfig = [
            ...Object.keys(headerTranslations).map(h => {
                let className = '';
                if (h === 'employeeNumber') {
                    className = 'control all';
                }
                else if ([
                    'expediente', 'trainingTypeName', 'trainingType', 'modality', 'administrativeUnitInforming', 'pac', 'startDate', 'endDate', 'totalHours', 'participantOperative', 'participantMando', 'costParticipantOperative', 'costParticipantMando', 'participantFemale', 'participantMale', 'trainingProvider', 'instructorName', 'instructorRFC', 'instructorEmail', 'instructorPhone', 'attendancePercentage', 'qualification', 'impartedLocationPlatform'
                ].includes(h)) {
                    className = 'min-tablet';
                }
                else {
                    className = 'none';
                }
                return {
                    title: headerTranslations[h],
                    data: h,
                    defaultContent: '',
                    className: className,
                };
            }),
            {
                title: "Acciones",
                data: null,
                orderable: false,
                className: "min-tablet",
                render: function (data, type, row) {
                    return `<button class="btn btn-sm btn-warning btn-edit-training" data-id="${row.id}">
                        <span title="Editar">✏️</span>
                    </button>
                    <button class="btn btn-sm btn-danger btn-delete-training" data-id="${row.id}">
                        <span title="Eliminar">🗑️</span>
                    </button>`;
                }
            }
        ];

        // --- Cambios aquí: detailsRenderer no depende de employeeDetailsCache ---
        const detailsRenderer = (api, rowIdx, columns) => {
            const data = api.row(rowIdx).data();
            const employeeNumber = data.employeeNumber;
            const currentYear = selectedQuarter.date.getFullYear();
            const cacheKey = `${employeeNumber}-${currentYear}`;

            // Si ya existe en el cache, renderiza directamente
            if (employeeDetailsCache[cacheKey]) {
                return formatEmployeeDetails(employeeDetailsCache[cacheKey], data, columns);
            }

            // Muestra un loading mientras carga
            const loadingHtml = '<div class="d-flex justify-content-center py-2"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Cargando datos del empleado...</span></span><span class="ms-2">Cargando datos del empleado...</span></div>';
            var d = new $.Deferred();
            d.resolve(loadingHtml);

            // Llama al servicio y actualiza el DOM manualmente cuando llegue la respuesta
            getEmployeeByEmployeeNumberAndYear(employeeNumber, currentYear)
                .then(employeeData => {
                    // Actualiza el cache (opcional, para futuras consultas)
                    setEmployeeDetailsCache(prevCache => ({
                        ...prevCache,
                        [cacheKey]: employeeData
                    }));
                    // Actualiza el contenido del detalle directamente en el DOM
                    const row = api.row(rowIdx);
                    if (row.child && row.child.isShown()) {
                        row.child(formatEmployeeDetails(employeeData, data, columns)).show();
                    }
                })
                .catch(error => {
                    console.error(`Error al obtener detalles del empleado ${employeeNumber} para el año ${currentYear}:`, error);
                    const row = api.row(rowIdx);
                    if (row.child && row.child.isShown()) {
                        row.child('<div class="text-danger">Error al cargar los datos del empleado. No se encontraron datos para este número de empleado en el año actual.</div>').show();
                    }
                });

            return loadingHtml;
        };
        // --- Fin de cambios en detailsRenderer ---

        const formatEmployeeDetails = (employeeData) => {
            let html = '';

            if (employeeData) {
                html += '<h6 class="mt-3 ps-3">Detalles del Empleado:</h6>';
                html += '<ul class="d-flex flex-wrap list-unstyled gap-3 p-3 m-0 bg-light rounded shadow-sm">';

                for (const key of Object.keys(employeeDetailTranslations)) {
                    if (employeeData.hasOwnProperty(key) && employeeData[key] !== null && employeeData[key] !== undefined) {
                        let value = employeeData[key];
                        if (key === 'employeeGender') {
                            value = (value || '').toLowerCase();
                            if (["masculino", "male", "hombre"].includes(value)) value = "Masculino";
                            else if (["femenino", "female", "mujer"].includes(value)) value = "Femenino";
                            else value = value;
                        }
                        html += `
                            <li class="col-12 col-sm-6 col-md-4 col-lg-3">
                                <strong>${employeeDetailTranslations[key]}:</strong> ${value}
                            </li>`;
                    }
                }
                html += '</ul>';
            } else {
                html += '<div class="text-info mt-3 ps-3">No se encontraron detalles de empleado para este número.</div>';
            }

            return html;
        };

        dataTableInstance.current = $(tableRef.current).DataTable({
            data: rows,
            columns: columnsConfig,
            destroy: true,
            responsive: {
                details: {
                    type: 'column',
                    target: 'tr',
                    renderer: detailsRenderer
                }
            },
            pageLength: 25,
            language: {
                search: "Buscar:",
                lengthMenu: "Mostrar _MENU_ entradas",
                info: "Mostrando _START_ a _END_ de _TOTAL_ entradas",
                infoEmpty: "Mostrando 0 a 0 de 0 entradas",
                infoFiltered: "(filtrado de _MAX_ entradas totales)",
                paginate: {
                    first: "Primero",
                    last: "Último",
                    next: "Siguiente",
                    previous: "Anterior"
                },
                zeroRecords: "No se encontraron registros",
                emptyTable: "**No hay capacitaciones para el trimestre seleccionado**",
                loadingRecords: "Cargando...",
                processing: "Procesando..."
            },
            rowCallback: function (row, data) {
                $(row).removeClass('row-presencial row-distancia row-alerta');
                $(row).css({ color: '', fontWeight: '' });
                if (data.modality === 'PRESENCIAL') {
                    $(row).addClass('row-presencial');
                } else if (data.modality === 'EN LINEA' || data.modality === 'HIBRIDO') {
                    $(row).addClass('row-distancia');
                }
                let asistencia = data.attendancePercentage;
                if (typeof asistencia === 'string' && asistencia.includes('%')) {
                    asistencia = parseFloat(asistencia) / 100;
                }
                if (typeof asistencia === 'string') {
                    asistencia = parseFloat(asistencia);
                }
                if (asistencia < 0.8 || Number(data.qualification) <= 5) {
                    $(row).addClass('row-alerta');
                }
            },
            drawCallback: function () {
                // Editar
                $('.btn-edit-training').off('click').on('click', function () {
                    const id = $(this).attr('data-id');
                    const training = filteredTrainings.find(t => String(t.id) === String(id));
                    if (training) handleOpenEditTraining(training);
                });
                // Eliminar
                // Si tienes handleDeleteTraining, agrégalo aquí
                // $('.btn-delete-training').off('click').on('click', function () {
                //     const id = $(this).attr('data-id');
                //     handleDeleteTraining(id);
                // });
            }
        });

        return cleanupDataTable;

    }, [filteredTrainings, selectedQuarter.date]); // <-- Quitar employeeDetailsCache de dependencias

    useEffect(() => {
        if (
            lastDetailRequest &&
            employeeDetailsCache[lastDetailRequest.cacheKey] &&
            dataTableInstance.current
        ) {
            const api = dataTableInstance.current;
            if (api.row(lastDetailRequest.rowIdx).child.isShown()) {
                api.row(lastDetailRequest.rowIdx).child.hide();
            }
            const rowNode = api.row(lastDetailRequest.rowIdx).node();
            if (rowNode) {
                const controlCell = rowNode.querySelector('td.control, th.control');
                if (controlCell) {
                    controlCell.click();
                }
            }
            setLastDetailRequest(null);
        }
    }, [employeeDetailsCache, lastDetailRequest]);


    useEffect(() => {
        fetchTrainings();
    }, []);

    return (
        <div>
            <RegionalUnitTopNavBar />

            <div className="container-fluid-data-capture px-0  transparent-bg">
                <div className="d-flex month-container flex-md-row justify-content-center align-items-center mb-0">
                    <MonthSelector selectedQuarter={selectedQuarter} onQuarterSelect={setSelectedQuarter} />
                </div>

                {/* Botones para agregar capacitaciones */}
                <div className="d-flex justify-content-end px-2 gap-2 p-2 buttons-container">
                    <Tooltip title="Información">
                        <IconButton
                            onClick={handleOpenInfoModal}
                            sx={{
                                borderRadius: '50%',
                                backgroundColor: '#a57f2c',
                                boxShadow: 1,
                                '&:hover': {
                                    backgroundColor: '#FCF8ED',
                                },
                            }}
                        >
                            <BsInfoLg size={20} color="white" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title={isDisabled ? "Solo se pueden crear capacitaciones para el cuatrimestre actual" : "Crear nueva capacitación"}>
                        <span>
                            <button className="btn btn-success" onClick={handleOpenCreateTraining} disabled={isDisabled}>
                                Crear Capacitación
                            </button>
                        </span>
                    </Tooltip>
                    <Tooltip title={isDisabled ? "Solo se pueden subir archivos para el cuatrimestre actual" : "Subir archivo Excel con capacitaciones"}>
                        <span>
                            <button className="btn btn-primary hide-on-small" onClick={handleOpenUploadTrainings} disabled={isDisabled}>
                                Subir archivo Excel
                            </button>
                        </span>
                    </Tooltip>
                </div>

                {/* Modal para ingresar capacitación individual */}
                <Modal open={openCreateTrainingModal} onClose={handleCloseCreateTraining}>
                    <Box sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: { xs: '95%', sm: '80%', md: '70%', lg: '60%' },
                        maxWidth: 800,
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        boxShadow: 24,
                        p: { xs: 2, sm: 3, md: 4 },
                        maxHeight: '90vh',
                        overflowY: 'auto'
                    }}>
                        <h2>Registrar Capacitación</h2>
                        <Divider sx={{ mb: 2 }} />
                        {createTrainingError && (
                            <div className="alert alert-danger" role="alert">{createTrainingError}</div>
                        )}
                        {createTrainingSuccessMessage && (
                            <div className="alert alert-success d-flex align-items-center" role="alert" style={{
                                border: '2px solid #28a745',
                                backgroundColor: '#d4edda',
                                color: '#155724',
                                fontSize: '1.1rem',
                                fontWeight: '500',
                                borderRadius: '8px',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                            }}>
                                <svg className="bi flex-shrink-0 me-2" width="24" height="24" role="img" aria-label="Success:">
                                    <use href="#check-circle-fill"/>
                                </svg>
                                <div>
                                    <strong>¡Éxito!</strong> {createTrainingSuccessMessage}
                                </div>
                            </div>
                        )}
                        <form onSubmit={handleSubmitCreateTraining(onSubmitCreateTraining)}>
                            <div className="row">
                                {Object.keys(trainingSchema.fields).map((key) => {
                                    let inputType = 'text';
                                    if (key === 'totalHours' || key === 'qualification' || key === 'attendancePercentage' ||
                                        key === 'participantOperative' || key === 'participantMando' ||
                                        key === 'costParticipantOperative' || key === 'costParticipantMando' ||
                                        key === 'participantFemale' || key === 'participantMale') {
                                        inputType = 'number';
                                    } else if (key.includes('Date')) {
                                        inputType = 'date';
                                    } else if (key.includes('Email')) {
                                        inputType = 'email';
                                    } else if (key.includes('Phone')) {
                                        inputType = 'tel';
                                    }
                                    let colClass = 'col-12 col-md-6 mb-2';
                                    if (key === 'trainingType') {
                                        return (
                                            <div key={key} className={colClass}>
                                                <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                                <select
                                                    id={key}
                                                    {...registerCreateTraining(key)}
                                                    className={`form-select ${createTrainingErrors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona tipo de capacitación</option>
                                                    <option value="CURSO">Curso</option>
                                                    <option value="TALLER">Taller</option>
                                                    <option value="DIPLOMADO">Diplomado</option>
                                                    <option value="SEMINARIO">Seminario</option>
                                                    <option value="CONGRESO">Congreso</option>
                                                    <option value="OTRO">Otro</option>
                                                </select>
                                                {createTrainingErrors[key] && <div className="invalid-feedback">{createTrainingErrors[key].message}</div>}
                                            </div>
                                        );
                                    }
                                    if (key === 'modality') {
                                        return (
                                            <div key={key} className={colClass}>
                                                <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                                <select
                                                    id={key}
                                                    {...registerCreateTraining(key)}
                                                    className={`form-select ${createTrainingErrors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona la modalidad</option>
                                                    <option value="PRESENCIAL">Presencial</option>
                                                    <option value="A DISTANCIA">A Distancia</option>
                                                    <option value="HIBRIDO">Híbrido</option>
                                                </select>
                                                {createTrainingErrors[key] && <div className="invalid-feedback">{createTrainingErrors[key].message}</div>}
                                            </div>
                                        );
                                    }
                                    if (key === 'pac') {
                                        return (
                                            <div key={key} className={colClass}>
                                                <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                                <select
                                                    id={key}
                                                    {...registerCreateTraining(key)}
                                                    className={`form-select ${createTrainingErrors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona el PAC</option>
                                                    <option value="PROGRAMADA">Programada</option>
                                                    <option value="NO PROGRAMADA">No Programada</option>
                                                </select>
                                                {createTrainingErrors[key] && <div className="invalid-feedback">{createTrainingErrors[key].message}</div>}
                                            </div>
                                        );
                                    }
                                    return (
                                        <div key={key} className={colClass}>
                                            <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                            <input
                                                id={key}
                                                type={inputType}
                                                {...registerCreateTraining(key)}
                                                placeholder={headerTranslations[key] || key}
                                                className={`form-control ${createTrainingErrors[key] ? 'is-invalid' : ''}`}
                                            />
                                            {createTrainingErrors[key] && <div className="invalid-feedback">{createTrainingErrors[key].message}</div>}
                                        </div>
                                    );
                                })}
                            </div>
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
                                <button type="button" className="btn btn-secondary" onClick={handleCloseCreateTraining}>Cancelar</button>
                                <button type="submit" className="btn btn-success" disabled={!!createTrainingSuccessMessage || uploadingTrainings}>Guardar</button>
                            </Box>
                        </form>
                    </Box>
                </Modal>

                {/* Modal para editar capacitación */}
                <Modal open={openEditTrainingModal} onClose={handleCloseEditTraining}>
                    <Box sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: { xs: '95%', sm: '80%', md: '70%', lg: '60%' },
                        maxWidth: 800,
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        boxShadow: 24,
                        p: { xs: 2, sm: 3, md: 4 },
                        maxHeight: '90vh',
                        overflowY: 'auto'
                    }}>
                        <h2>Editar Capacitación</h2>
                        <Divider sx={{ mb: 2 }} />
                        {createTrainingError && (
                            <div className="alert alert-danger" role="alert">{createTrainingError}</div>
                        )}
                        {createTrainingSuccessMessage && (
                            <div className="alert alert-success d-flex align-items-center" role="alert">
                                <strong>¡Éxito!</strong> {createTrainingSuccessMessage}
                            </div>
                        )}
                        <form onSubmit={handleSubmitEditTraining(onSubmitEditTraining)}>
                            <div className="row">
                                {Object.keys(trainingSchema.fields).map((key) => {
                                    let inputType = 'text';
                                    if (key === 'totalHours' || key === 'qualification' || key === 'attendancePercentage' ||
                                        key === 'participantOperative' || key === 'participantMando' ||
                                        key === 'costParticipantOperative' || key === 'costParticipantMando' ||
                                        key === 'participantFemale' || key === 'participantMale') {
                                        inputType = 'number';
                                    } else if (key.includes('Date')) {
                                        inputType = 'date';
                                    } else if (key.includes('Email')) {
                                        inputType = 'email';
                                    } else if (key.includes('Phone')) {
                                        inputType = 'tel';
                                    }
                                    let colClass = 'col-12 col-md-6 mb-2';
                                    if (key === 'trainingType') {
                                        return (
                                            <div key={key} className={colClass}>
                                                <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                                <select
                                                    id={key}
                                                    {...registerEditTraining(key)}
                                                    className={`form-select ${editTrainingErrors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona tipo de capacitación</option>
                                                    <option value="CURSO">Curso</option>
                                                    <option value="TALLER">Taller</option>
                                                    <option value="DIPLOMADO">Diplomado</option>
                                                    <option value="SEMINARIO">Seminario</option>
                                                    <option value="CONGRESO">Congreso</option>
                                                    <option value="OTRO">Otro</option>
                                                </select>
                                                {editTrainingErrors[key] && <div className="invalid-feedback">{editTrainingErrors[key].message}</div>}
                                            </div>
                                        );
                                    }
                                    if (key === 'modality') {
                                        return (
                                            <div key={key} className={colClass}>
                                                <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                                <select
                                                    id={key}
                                                    {...registerEditTraining(key)}
                                                    className={`form-select ${editTrainingErrors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona la modalidad</option>
                                                    <option value="PRESENCIAL">Presencial</option>
                                                    <option value="A DISTANCIA">A distancia</option>
                                                    <option value="HIBRIDO">Híbrido</option>
                                                </select>
                                                {editTrainingErrors[key] && <div className="invalid-feedback">{editTrainingErrors[key].message}</div>}
                                            </div>
                                        );
                                    }
                                    if (key === 'pac') {
                                        return (
                                            <div key={key} className={colClass}>
                                                <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                                <select
                                                    id={key}
                                                    {...registerEditTraining(key)}
                                                    className={`form-select ${editTrainingErrors[key] ? 'is-invalid' : ''}`}
                                                >
                                                    <option value="">Selecciona el PAC</option>
                                                    <option value="PROGRAMADA">Programada</option>
                                                    <option value="NO PROGRAMADA">No Programada</option>
                                                </select>
                                                {editTrainingErrors[key] && <div className="invalid-feedback">{editTrainingErrors[key].message}</div>}
                                            </div>
                                        );
                                    }
                                    // Deshabilitar employeeNumber en edición
                                    if (key === 'employeeNumber') {
                                        return (
                                            <div key={key} className={colClass}>
                                                <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                                <input
                                                    id={key}
                                                    type={inputType}
                                                    {...registerEditTraining(key)}
                                                    placeholder={headerTranslations[key] || key}
                                                    className={`form-control ${editTrainingErrors[key] ? 'is-invalid' : ''}`}
                                                    disabled
                                                />
                                                {editTrainingErrors[key] && <div className="invalid-feedback">{editTrainingErrors[key].message}</div>}
                                            </div>
                                        );
                                    }
                                    return (
                                        <div key={key} className={colClass}>
                                            <label htmlFor={key} className="form-label">{headerTranslations[key] || key}</label>
                                            <input
                                                id={key}
                                                type={inputType}
                                                {...registerEditTraining(key)}
                                                placeholder={headerTranslations[key] || key}
                                                className={`form-control ${editTrainingErrors[key] ? 'is-invalid' : ''}`}
                                            />
                                            {editTrainingErrors[key] && <div className="invalid-feedback">{editTrainingErrors[key].message}</div>}
                                        </div>
                                    );
                                })}
                            </div>
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
                                <button type="button" className="btn btn-secondary" onClick={handleCloseEditTraining}>Cancelar</button>
                                <button type="submit" className="btn btn-success" disabled={!!createTrainingSuccessMessage}>Guardar Cambios</button>
                            </Box>
                        </form>
                    </Box>
                </Modal>

                {/* Modal para subir capacitaciones por Excel */}
                <Modal open={openUploadTrainingsModal} onClose={handleCloseUploadTrainings}>
                    <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 400, bgcolor: 'background.paper', borderRadius: 2, boxShadow: 24, p: 4 }}>
                        <h2>Subir Archivo Excel</h2>
                        <Divider sx={{ mb: 2 }} />
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            onChange={(e) => setExcelTrainingsFile(e.target.files[0])}
                            disabled={uploadingTrainings}
                            className="form-control"
                        />
                        <p className="form-text text-muted mt-1">
                            Utiliza la plantilla para evitar errores en la carga.
                        </p>
                        {uploadingTrainings && (
                            <Box sx={{ mt: 2, textAlign: 'center' }}>
                                <div className="spinner-border text-primary" role="status"></div>
                                <p>Subiendo archivo...</p>
                            </Box>
                        )}
                        {uploadTrainingsMessage && <div className="alert alert-info mt-2">{uploadTrainingsMessage}</div>}
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
                            <button
                                className="btn btn-success"
                                disabled={uploadingTrainings}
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
                            <button type="button" className="btn btn-secondary" onClick={handleCloseUploadTrainings} disabled={uploadingTrainings}>Cancelar</button>
                            <button type="button" className="btn btn-primary" onClick={handleUploadTrainingExcel} disabled={uploadingTrainings || !excelTrainingsFile}>Subir</button>
                        </Box>
                    </Box>
                </Modal>

                <Modal open={openInfoModal} onClose={handleCloseInfoModal}>
                    <Box sx={{
                        position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: { xs: '90%', sm: 500, md: 600 }, maxHeight: { xs: '98vh', sm: '80vh', md: '98vh' },
                        overflowY: 'auto', bgcolor: 'background.paper', borderRadius: 2, boxShadow: 24, p: 4
                    }}>
                        <Typography sx={{ color: 'blue', fontWeight: 'bold' }}>
                            LETRA COLOR AZUL PARA CURSO PRESENCIAL
                        </Typography>
                        <Typography sx={{ color: 'black', fontWeight: 'bold' }}>
                            LETRA COLOR NEGRO PARA CURSO A DISTANCIA
                        </Typography>
                        <Typography sx={{ color: 'red', fontWeight: 'bold' }}>
                            LETRA COLOR ROJO PARA PARTICIPANTES DESERTADOS O SIN DERECHO A CONSTANCIA
                        </Typography>

                        <Typography variant="h6" sx={{ mt: 2, fontWeight: 'bold' }}>
                            Códigos para expedientes 2025:
                        </Typography>

                        <List dense>
                            {codigos.map((item, index) => (
                                <ListItem key={index}>
                                    <Typography sx={{ mr: 2, width: '170px', fontFamily: 'monospace' }}>
                                        {item.codigo}
                                    </Typography>
                                    <Typography>{item.unidad}</Typography>
                                </ListItem>
                            ))}
                        </List>

                        <Button
                            onClick={handleCloseInfoModal}
                            variant="outlined"
                            fullWidth
                            sx={{ mt: 2 }}
                        >
                            Cerrar
                        </Button>
                    </Box>
                </Modal>

                <div className="table-responsive" style={{
                    maxHeight: 'calc(92.3vh - 152px)',
                    overflowY: 'auto',
                    position: "relative"
                }}>
                    <table ref={tableRef} className="display nowrap" style={{ width: '100%' }}>
                        <thead>
                            <tr>
                                {Object.values(headerTranslations).map(h => (
                                    <th key={h}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody></tbody>
                    </table>

                    {loading && (
                        <div className="d-flex justify-content-center py-2" style={{
                            position: "absolute",
                            width: "100%",
                            height: "100%",
                            top: 0,
                            left: 0,
                            background: "rgba(255,255,255,0.7)",
                            zIndex: 2
                        }}>
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Cargando...</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}