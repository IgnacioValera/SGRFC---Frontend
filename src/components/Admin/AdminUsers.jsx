import React, { useEffect, useState, useRef, useCallback } from "react";
import { Modal, Box, Divider, Button, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import $ from "jquery";
import "datatables.net";
import "datatables.net-responsive";
import { FaEye, FaEyeSlash, FaTrashAlt, FaUserShield } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

import { getAllUsers, deleteUser, updateUserRole } from "../../services/UserService";

import AdminTopNavBar from "./AdminTopNavBar";
import YearSelector from "../RegionalUnit/YearSelector";

const userSchema = yup.object().shape({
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

export default function AdminUsers() {
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [openCreateModal, setOpenCreateModal] = useState(false);
    const [openUploadModal, setOpenUploadModal] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadMessage, setUploadMessage] = useState("");
    const [excelFile, setExcelFile] = useState(null);

    const [createError, setCreateError] = useState("");
    const [createSuccessMessage, setCreateSuccessMessage] = useState("");
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [tableHeaders, setTableHeaders] = useState([]);
    const [visiblePasswords, setVisiblePasswords] = useState({});

    const [openDeleteConfirmModal, setOpenDeleteConfirmModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [deleteErrorMessage, setDeleteErrorMessage] = useState("");
    const [deleteSuccessMessage, setDeleteSuccessMessage] = useState("");

    const [openRoleConfirmModal, setOpenRoleConfirmModal] = useState(false);
    const [userToUpdateRole, setUserToUpdateRole] = useState(null);
    const [roleUpdateErrorMessage, setRoleUpdateErrorMessage] = useState("");
    const [roleUpdateSuccessMessage, setRoleUpdateSuccessMessage] = useState("");

    const [tableKey, setTableKey] = useState(0);

    const dataTableRef = useRef(null);
    const togglePasswordVisibilityRef = useRef(null);
    const handleDeleteUserRef = useRef(null);
    const handleUpdateUserRoleRef = useRef(null);

    const getCurrentUser = useCallback(() => {
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const username = localStorage.getItem('username');
            const userId = localStorage.getItem('userId');
            return user?.username || username || userId || null;
        } catch (error) {
            console.error('Error getting current user:', error);
            return null;
        }
    }, []);

    const currentUser = getCurrentUser();

    const togglePasswordVisibility = useCallback((userId) => {
        setVisiblePasswords(prev => ({
            ...prev,
            [userId]: !prev[userId]
        }));
    }, []);

    useEffect(() => {
        togglePasswordVisibilityRef.current = togglePasswordVisibility;
    }, [togglePasswordVisibility]);

    const renderPassword = useCallback((password, userId) => {
        const isVisible = visiblePasswords[userId];
        const passwordText = isVisible ? password : '••••••••';
        const iconClass = isVisible ? 'fa-eye-slash' : 'fa-eye';
        const title = isVisible ? "Ocultar contraseña" : "Mostrar contraseña";

        return `
            <div class="password-field" data-user-id="${userId}">
                <span>${passwordText}</span>
                <button
                    type="button"
                    class="password-toggle-btn"
                    title="${title}"
                >
                    <i class="fa ${iconClass}"></i>
                </button>
            </div>
        `;
    }, [visiblePasswords]);

    const translateRole = useCallback((role) => {
        if (role === 'ROLE_REGIONAL_UNIT') return 'Unidad Regional';
        if (role === 'ROLE_ADMIN') return 'Admin';
        return role;
    }, []);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(userSchema),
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

    const handleDeleteUser = useCallback((user) => {
        setUserToDelete(user);
        setDeleteErrorMessage("");
        setDeleteSuccessMessage("");
        setOpenDeleteConfirmModal(true);
    }, []);

    const handleCloseDeleteConfirm = useCallback(() => {
        setOpenDeleteConfirmModal(false);
        setUserToDelete(null);
        setDeleteErrorMessage("");
        setDeleteSuccessMessage("");
    }, []);

    const confirmDeleteUser = async () => {
        if (!userToDelete) return;

        setDeleteErrorMessage("");
        setDeleteSuccessMessage("");

        try {
            await deleteUser(userToDelete._id || userToDelete.id);
            setDeleteSuccessMessage(`Usuario ${userToDelete.username || userToDelete.name} eliminado exitosamente.`);

            setTimeout(() => {
                handleCloseDeleteConfirm();
                fetchUsers();
            }, 1500);
        } catch (e) {
            console.error("Error al eliminar usuario:", e);
            const errorMessage = e.response?.data?.message || e.message || "Error desconocido al eliminar el usuario.";
            setDeleteErrorMessage(errorMessage);
        }
    };

    const handleUpdateUserRole = useCallback((user) => {
        setUserToUpdateRole(user);
        setRoleUpdateErrorMessage("");
        setRoleUpdateSuccessMessage("");
        setOpenRoleConfirmModal(true);
    }, []);

    const handleCloseRoleConfirm = useCallback(() => {
        setOpenRoleConfirmModal(false);
        setUserToUpdateRole(null);
        setRoleUpdateErrorMessage("");
        setRoleUpdateSuccessMessage("");
    }, []);

    const confirmUpdateUserRole = async () => {
        if (!userToUpdateRole) return;

        setRoleUpdateErrorMessage("");
        setRoleUpdateSuccessMessage("");

        try {
            const updatedUser = { ...userToUpdateRole }; // Clonar el usuario

            let currentRoles = Array.isArray(updatedUser.roles) ? [...updatedUser.roles] : [];

            if (!currentRoles.includes('ROLE_ADMIN')) {
                currentRoles.push('ROLE_ADMIN');
            }

            updatedUser.roles = currentRoles;

            await updateUserRole(updatedUser); 
            
            setRoleUpdateSuccessMessage(`Usuario ${userToUpdateRole.username || userToUpdateRole.name} ahora es ROLE_ADMIN.`);

            setTimeout(() => {
                handleCloseRoleConfirm();
                fetchUsers();
            }, 1500);
        } catch (e) {
            console.error("Error al actualizar rol de usuario:", e);
            const errorMessage = e.response?.data?.message || e.message || "Error desconocido al actualizar el rol.";
            setRoleUpdateErrorMessage(errorMessage);
        }
    };

    useEffect(() => {
        handleDeleteUserRef.current = handleDeleteUser;
        handleUpdateUserRoleRef.current = handleUpdateUserRole;
    }, [handleDeleteUser, handleUpdateUserRole]);


    const fetchUsers = async () => {
        setLoadingUsers(true);
        setTableHeaders([]);
        setUsers([]);
        setTableKey(prevKey => prevKey + 1);

        try {
            const data = await getAllUsers();
            const currentLoggedInUser = getCurrentUser();

            const filteredData = data.filter(user => user.username !== currentLoggedInUser);

            const defaultKeys = ["username", "name", "email", "password", "roles"]; 
            const keys = filteredData.length > 0 ? Object.keys(filteredData[0]) : defaultKeys;
            const excluded = ['_id', 'id', 'enabled', '__v', '_class', 'verificationToken', 'resetPasswordCode', 'resetCodeExpiry', 'regionalUnit'];
            const filteredHeaders = keys.filter(k => !excluded.includes(k));

            if (!filteredHeaders.includes('actions')) {
                filteredHeaders.push('actions');
            }

            setTableHeaders(filteredHeaders);
            setUsers(filteredData);

        } catch (e) {
            console.error("Error al obtener usuarios:", e);
            setUsers([]);
            setTableHeaders([]);
        } finally {
            setLoadingUsers(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [getCurrentUser]);

    useEffect(() => {
        if (!document.querySelector('link[href*="font-awesome"]')) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css';
            document.head.appendChild(link);
        }
    }, []);

    useEffect(() => {
        setVisiblePasswords({});
    }, [users]);

    const tableRef = useRef(null);
    const headerTranslations = {
        username: "Unidad Regional",
        name: "Nombre Completo",
        email: "Correo Electrónico",
        password: "Contraseña",
        roles: "Rol",
        actions: "Acciones"
    };

    const employeeDetailTranslations = {
        username: "Unidad Regional",
        name: "Nombre Completo",
        email: "Correo Electrónico",
        password: "Contraseña",
        roles: "Rol",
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
            if (dataTableRef.current) {
                dataTableRef.current.destroy();
                dataTableRef.current = null;
            }
        };

        if (!tableRef.current || tableHeaders.length === 0 || loadingUsers) {
            cleanupDataTable();
            return;
        }

        const dtColumns = tableHeaders.map(header => {
            if (header === 'actions') {
                return {
                    title: headerTranslations[header] || header,
                    data: null,
                    defaultContent: '',
                    orderable: false,
                    searchable: false,
                    render: function (data, type, row) {
                        const userId = row._id || row.id || row.username;
                        const userNameForActions = row.name || row.username;
                        const isUserAdmin = Array.isArray(row.roles) && row.roles.includes('ROLE_ADMIN');

                        let buttonsHtml = `
                            <button
                                type="button"
                                class="btn btn-danger btn-sm me-1 delete-user-btn mb-1"
                                data-user-id="${userId}"
                                data-user-name="${userNameForActions}"
                                title="Eliminar ${userNameForActions}"
                            >
                                <i class="fa fa-trash-alt"></i>
                            </button>
                        `;

                        if (!isUserAdmin) {
                            buttonsHtml += `
                                <button
                                    type="button"
                                    class="btn btn-info btn-sm make-admin-btn"
                                    data-user-id="${userId}"
                                    data-user-name="${userNameForActions}"
                                    title="Hacer Administrador a ${userNameForActions}"
                                >
                                    <i class="fa fa-user-shield"></i>
                                </button>
                            `;
                        }

                        return `<div class="d-flex">${buttonsHtml}</div>`;
                    }
                };
            }
            return {
                title: headerTranslations[header] || header,
                data: header,
                defaultContent: '',
                ...(header === 'password' && {
                    render: function (data, type, row) {
                        if (type === 'display') {
                            const userId = row._id || row.id || row.username;
                            return renderPassword(data, userId);
                        }
                        return data;
                    }
                }),
                ...(header === 'roles' && {
                    render: function (data, type) {
                        if (type === 'display') {
                            if (Array.isArray(data)) {
                                return data.map(role => translateRole(role)).join(', ');
                            }
                            return translateRole(data);
                        }
                        return data;
                    }
                }),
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
            };
        });

        dataTableRef.current = $(tableRef.current).DataTable({
            data: users,
            columns: dtColumns,
            searching: true, paging: true, info: true, ordering: true,
            responsive: false, pageLength: 25,
            destroy: true,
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

        $(tableRef.current).off('click', '.password-toggle-btn');
        $(tableRef.current).on('click', '.password-toggle-btn', function() {
            const userId = $(this).closest('.password-field').data('userId');
            if (togglePasswordVisibilityRef.current) {
                togglePasswordVisibilityRef.current(userId);
            }
        });

        $(tableRef.current).off('click', '.delete-user-btn');
        $(tableRef.current).on('click', '.delete-user-btn', function() {
            const userId = $(this).data('userId');
            const userName = $(this).data('user-name');
            const user = users.find(u => (u._id === userId || u.id === userId || u.username === userId));
            if (handleDeleteUserRef.current && user) {
                handleDeleteUserRef.current(user);
            } else {
                console.warn('Usuario no encontrado para eliminar o función no disponible.');
            }
        });

        $(tableRef.current).off('click', '.make-admin-btn');
        $(tableRef.current).on('click', '.make-admin-btn', function() {
            const userId = $(this).data('userId');
            const userName = $(this).data('user-name');
            const user = users.find(u => (u._id === userId || u.id === userId || u.username === userId));
            if (handleUpdateUserRoleRef.current && user) {
                handleUpdateUserRoleRef.current(user);
            } else {
                console.warn('Usuario no encontrado para actualizar rol o función no disponible.');
            }
        });

        return () => {
            $(tableRef.current).off('click', '.password-toggle-btn');
            $(tableRef.current).off('click', '.delete-user-btn');
            $(tableRef.current).off('click', '.make-admin-btn');
            cleanupDataTable();
        };

    }, [users, tableHeaders, loadingUsers, tableKey, renderPassword, translateRole]);


    const createEmployee = async (data) => {
        console.log("Creating employee with data (placeholder):", data);
        return new Promise(resolve => setTimeout(() => resolve({ message: "Employee created" }), 1000));
    };
    const uploadEmployeesExcel = async (file) => {
        console.log("Uploading file (placeholder):", file.name);
        return new Promise(resolve => setTimeout(() => resolve("Upload successful"), 1000));
    };


    const onSubmit = async (data) => {
        setCreateError("");
        setCreateSuccessMessage("");
        try {
            await createEmployee(data);
            setCreateSuccessMessage("¡Empleado creado exitosamente!");
            setTimeout(() => {
                fetchUsers();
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
                fetchUsers();
            }, 1000);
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

            <style>
                {`
                    .password-toggle-btn {
                        border: none;
                        background: transparent;
                        color: #6c757d;
                        padding: 4px 8px;
                        border-radius: 4px;
                        transition: all 0.2s;
                        cursor: pointer;
                        margin-left: 8px;
                    }
                    .password-toggle-btn:hover {
                        background-color: #e9ecef;
                        color: #495057;
                    }
                    .password-toggle-btn:focus {
                        outline: none;
                        box-shadow: 0 0 0 2px rgba(0,123,255,0.25);
                    }
                    .password-field {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        width: 100%;
                    }
                    .password-field span {
                        flex: 1;
                    }
                    /* Estilos para los botones de acción */
                    .delete-user-btn, .make-admin-btn {
                        display: flex;
                        align-items: center;
                        gap: 5px;
                        width: fit-content;
                        padding: 6px 10px;
                        margin-bottom: 5px;
                        white-space: nowrap;
                    }
                    .delete-user-btn i, .make-admin-btn i {
                        font-size: 14px;
                    }
                `}
            </style>

            <div className="container-fluid px-0">
                <div className="d-flex container-top justify-content-end px-2 gap-2 p-2 buttons-container">
                    <div className="d-flex flex-column flex-sm-row gap-2">
                        <button className="btn btn-success" onClick={() => navigate('/register')}>Crear usuario</button>
                    </div>
                </div>

                <Modal open={openCreateModal} onClose={handleCloseCreate}>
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
                            <div className="row">
                                {Object.keys(userSchema.fields).map((key) => {
                                    let inputType = 'text';
                                    if (key === 'employeeAge' || key === 'employeePosition' || key === 'employeeNumber') {
                                        inputType = 'number';
                                    }

                                    let colClass = 'col-12 col-md-6 mb-2';

                                    return (
                                        <div key={key} className={colClass}>
                                            <label htmlFor={key} className="form-label">
                                                {employeeDetailTranslations[key] || key}
                                            </label>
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
                                            ) : (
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
                            </div>

                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>
                                <button type="button" className="btn btn-secondary" onClick={handleCloseCreate}>Cancelar</button>
                                <button type="submit" className="btn btn-success" disabled={!!createSuccessMessage}>Guardar</button>
                            </Box>
                        </form>
                    </Box>
                </Modal>

                <Modal open={openDeleteConfirmModal} onClose={handleCloseDeleteConfirm}>
                    <Box sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: { xs: '90%', sm: 400 },
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        boxShadow: 24,
                        p: 4,
                        textAlign: 'center'
                    }}>
                        <Typography variant="h6" component="h2" gutterBottom>
                            Confirmar Eliminación
                        </Typography>
                        <Typography sx={{ mt: 2 }}>
                            ¿Estás seguro de que quieres eliminar al usuario "{userToDelete?.name}" ?
                            Esta acción es irreversible.
                        </Typography>
                        {deleteErrorMessage && (
                            <div className="alert alert-danger mt-3" role="alert">
                                {deleteErrorMessage}
                            </div>
                        )}
                        {deleteSuccessMessage && (
                            <div className="alert alert-success mt-3" role="alert">
                                {deleteSuccessMessage}
                            </div>
                        )}
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 3 }}>
                            <Button
                                variant="outlined"
                                onClick={handleCloseDeleteConfirm}
                                disabled={!!deleteSuccessMessage}
                            >
                                Cancelar
                            </Button>
                            <Button
                                variant="contained"
                                color="error"
                                onClick={confirmDeleteUser}
                                disabled={!!deleteSuccessMessage}
                            >
                                Eliminar
                            </Button>
                        </Box>
                    </Box>
                </Modal>

                <Modal open={openRoleConfirmModal} onClose={handleCloseRoleConfirm}>
                    <Box sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: { xs: '90%', sm: 400 },
                        bgcolor: 'background.paper',
                        borderRadius: 2,
                        boxShadow: 24,
                        p: 4,
                        textAlign: 'center'
                    }}>
                        <Typography variant="h6" component="h2" gutterBottom>
                            Confirmar Cambio de Rol
                        </Typography>
                        <Typography sx={{ mt: 2 }}>
                            ¿Estás seguro de que quieres convertir al usuario "{userToUpdateRole?.name}" en Administrador?
                        </Typography>
                        {roleUpdateErrorMessage && (
                            <div className="alert alert-danger mt-3" role="alert">
                                {roleUpdateErrorMessage}
                            </div>
                        )}
                        {roleUpdateSuccessMessage && (
                            <div className="alert alert-success mt-3" role="alert">
                                {roleUpdateSuccessMessage}
                            </div>
                        )}
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 3 }}>
                            <Button
                                variant="outlined"
                                onClick={handleCloseRoleConfirm}
                                disabled={!!roleUpdateSuccessMessage}
                            >
                                Cancelar
                            </Button>
                            <Button
                                variant="contained"
                                color="info"
                                onClick={confirmUpdateUserRole}
                                disabled={!!roleUpdateSuccessMessage}
                            >
                                Confirmar y Hacer Admin
                            </Button>
                        </Box>
                    </Box>
                </Modal>

                {loadingUsers ? (
                    <div className="d-flex justify-content-center align-items-center py-3">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Cargando empleados...</span>
                        </div>
                        <span className="ms-2">Cargando empleados...</span>
                    </div>
                ) : (
                    <div key={`table-wrapper-${tableKey}`} className="table-responsive" style={{
                        maxHeight: 'calc(100vh - 155px)',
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
                    </div>
                )}
            </div>
        </div>
    );
}