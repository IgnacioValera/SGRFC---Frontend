import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BsChevronLeft } from 'react-icons/bs';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

import { getUser, updateUser, changePassword } from '../../services/UserService';
// import api from '../../services/api'; // No se usa directamente en este componente, solo se importa en UserService
import { useAuth } from '../../context/AuthContext';

// --- Componente de Alerta (extraído para reusabilidad) ---
const Alert = ({ message, severity }) => {
    if (!message) return null;
    return (
        <div className={`alert alert-${severity}`}>
            {message}
        </div>
    );
};

export default function RegionalUnitProfile() {
    const { userId } = useAuth();
    const navigate = useNavigate();

    // Estados para los datos del usuario y del formulario
    const [user, setUser] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
    });
    const [alert, setAlert] = useState({ message: '', severity: '' });
    const [showPassword, setShowPassword] = useState({
        current: false,
        new: false,
    });
    const [errors, setErrors] = useState({});
    const [isSaving, setIsSaving] = useState(false);

    // --- Efecto para cargar los datos del usuario ---
    useEffect(() => {
        const fetchUserData = async () => {
            if (!userId) {
                console.error('userId no está disponible. Redirigiendo a login.');
                navigate('/login');
                return;
            }
            try {
                const userInfo = await getUser(userId);
                if (!userInfo) {
                    setAlert({ message: 'No se encontraron datos de usuario.', severity: 'error' });
                    return;
                }
                setUser(userInfo);
                setFormData(prev => ({
                    ...prev,
                    name: userInfo.name,
                    email: userInfo.email,
                }));
            } catch (error) {
                console.error('Error al obtener el perfil del usuario:', error);
                setAlert({ message: 'No se pudo cargar el perfil.', severity: 'error' });
                if (error.response?.status === 401 || error.message.includes('Unauthorized')) {
                    navigate('/login');
                }
            }
        };
        fetchUserData();
    }, [userId, navigate]);

    // --- Manejador de cambios en el formulario ---
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Limpiar error específico al cambiar el campo
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    // --- Validación de campos ---
    const validate = () => {
        const newErrors = {};
        const { name, email, currentPassword, newPassword, confirmNewPassword } = formData;

        if (!name.trim()) newErrors.name = 'El nombre es obligatorio.';
        if (!email.trim()) {
            newErrors.email = 'El correo es obligatorio.';
        } else if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)) {
            newErrors.email = 'El correo no es válido.';
        }

        // Solo valida contraseñas si el usuario empieza a escribir la contraseña actual
        if (currentPassword.trim()) {
            if (!newPassword.trim()) {
                newErrors.newPassword = 'Ingresa la nueva contraseña.';
            } else if (newPassword.length < 6) {
                newErrors.newPassword = 'La nueva contraseña debe tener al menos 6 caracteres.';
            }
            if (!confirmNewPassword.trim()) {
                newErrors.confirmNewPassword = 'Confirma la nueva contraseña.';
            } else if (newPassword !== confirmNewPassword) {
                newErrors.confirmNewPassword = 'Las contraseñas no coinciden.';
            }
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // --- Manejador de envío del formulario ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        setAlert({ message: '', severity: '' }); // Limpia alertas previas

        if (!validate()) {
            return;
        }

        if (!user?.id) {
            setAlert({ message: 'Error: ID de usuario no disponible.', severity: 'error' });
            return;
        }

        setIsSaving(true);
        let passwordChangeSuccess = false;
        let passwordErrorMessage = '';

        try {
            // Intenta cambiar la contraseña si los campos están llenos
            if (formData.currentPassword.trim() && formData.newPassword.trim()) {
                try {
                    await changePassword(user.id, formData.currentPassword, formData.newPassword);
                    passwordChangeSuccess = true;
                } catch (error) {
                    passwordErrorMessage = error.response?.data?.message || 'Error al cambiar la contraseña.';
                }
            }

            // Actualiza los datos personales (nombre/correo)
            const payload = {
                id: user.id,
                name: formData.name,
                email: formData.email,
            };
            const updatedUser = await updateUser(payload);
            setUser(updatedUser);
            setFormData(prev => ({
                ...prev,
                name: updatedUser.name,
                email: updatedUser.email,
            }));

            // Muestra mensajes de éxito/error combinados
            if (passwordErrorMessage) {
                setAlert({ message: `Perfil actualizado. ${passwordErrorMessage}`, severity: 'warning' });
            } else if (passwordChangeSuccess) {
                setAlert({ message: 'Datos y contraseña actualizados correctamente.', severity: 'success' });
            } else {
                setAlert({ message: 'Perfil actualizado exitosamente.', severity: 'success' });
            }

            // Limpia los campos de contraseña solo si no hubo error en el cambio de contraseña
            if (!passwordErrorMessage) {
                setFormData(prev => ({
                    ...prev,
                    currentPassword: '',
                    newPassword: '',
                    confirmNewPassword: '',
                }));
            }

        } catch (error) {
            const errorMessage = error.response?.data?.message || 'Hubo un error al actualizar el perfil.';
            setAlert({ message: errorMessage, severity: 'error' });
        } finally {
            setIsSaving(false);
        }
    };

    // --- Efecto para limpiar campos de nueva contraseña si se borra la actual ---
    useEffect(() => {
        if (!formData.currentPassword) {
            setFormData(prev => ({
                ...prev,
                newPassword: '',
                confirmNewPassword: '',
            }));
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.newPassword;
                delete newErrors.confirmNewPassword;
                return newErrors;
            });
        }
    }, [formData.currentPassword]);

    // --- Manejador para el botón de regresar ---
    const handleBack = () => {
        navigate('/employee-managment');
    };

    // --- Toggle de visibilidad de contraseña ---
    const togglePasswordVisibility = (field) => {
        setShowPassword(prev => ({ ...prev, [field]: !prev[field] }));
    };

    if (!user) {
        return <div className="loading-profile">Cargando perfil...</div>;
    }

    return (
        <div className='background-container-profile'>
            <div className='profile-container'>
                <button className="btn btn-outline" onClick={handleBack} aria-label="Regresar">
                    <BsChevronLeft size={20} />
                </button>

                <h1 className="profile-title">Perfil de la Unidad Regional</h1>
                {user.username && <h4>{user.username}</h4>}

                <form onSubmit={handleSubmit} className="profile-data">
                    <div className="profile-item">
                        <label className="label">Nombre:</label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className={`form-control${errors.name ? ' is-invalid' : ''}`}
                        />
                        {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                    </div>

                    <div className="profile-item">
                        <label className="label">Correo:</label>
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            className={`form-control${errors.email ? ' is-invalid' : ''}`}
                        />
                        {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                    </div>

                    {/* Contraseña Actual */}
                    <div className="profile-item password-field-container">
                        <label className="label">Contraseña Actual:</label>
                        <div className="input-group">
                            <input
                                type={showPassword.current ? 'text' : 'password'}
                                name="currentPassword"
                                value={formData.currentPassword}
                                onChange={handleChange}
                                className={`form-control${errors.currentPassword ? ' is-invalid' : ''}`}
                                placeholder="Ingresa tu contraseña actual para cambiarla"
                            />
                            <span
                                type="button"
                                className="password-toggle-btn"
                                onClick={() => togglePasswordVisibility('current')}
                                style={{
                                    position: 'absolute',
                                    right: '15px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    cursor: 'pointer',
                                    zIndex: 2,
                                }}
                                aria-label={showPassword.current ? 'Ocultar contraseña actual' : 'Mostrar contraseña actual'}
                            >
                                {showPassword.current ? <FaEyeSlash /> : <FaEye />}
                            </span>
                        </div>
                        {errors.currentPassword && <div className="invalid-feedback">{errors.currentPassword}</div>}
                    </div>

                    {/* Nueva Contraseña y Confirmar solo si hay algo en currentPassword */}
                    {formData.currentPassword.trim() !== '' && (
                        <>
                            <div className="profile-item password-field-container">
                                <label className="label">Nueva Contraseña:</label>
                                <div className="input-group">
                                    <input
                                        type={showPassword.new ? 'text' : 'password'}
                                        name="newPassword"
                                        value={formData.newPassword}
                                        onChange={handleChange}
                                        className={`form-control${errors.newPassword ? ' is-invalid' : ''}`}
                                        placeholder="Mínimo 6 caracteres"
                                    />
                                    <span
                                        type="button"
                                        className="password-toggle-btn"
                                        onClick={() => togglePasswordVisibility('new')}
                                        style={{
                                            position: 'absolute',
                                            right: '15px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            cursor: 'pointer',
                                            zIndex: 2,
                                        }}
                                        aria-label={showPassword.new ? 'Ocultar nueva contraseña' : 'Mostrar nueva contraseña'}
                                    >
                                        {showPassword.new ? <FaEyeSlash /> : <FaEye />}
                                    </span>
                                </div>
                                {errors.newPassword && <div className="invalid-feedback">{errors.newPassword}</div>}
                            </div>

                            <div className="profile-item password-field-container">
                                <label className="label">Confirmar Nueva Contraseña:</label>
                                <div className="input-group">
                                    <input
                                        type={showPassword.new ? 'text' : 'password'} // Usa el mismo estado de visibilidad que newPassword
                                        name="confirmNewPassword"
                                        value={formData.confirmNewPassword}
                                        onChange={handleChange}
                                        className={`form-control${errors.confirmNewPassword ? ' is-invalid' : ''}`}
                                        placeholder="Repite la nueva contraseña"
                                    />
                                    <span
                                        type="button"
                                        className="password-toggle-btn"
                                        onClick={() => togglePasswordVisibility('new')} // Usa el mismo estado de visibilidad que newPassword
                                        style={{
                                            position: 'absolute',
                                            right: '15px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            cursor: 'pointer',
                                            zIndex: 2,
                                        }}
                                        aria-label={showPassword.new ? 'Ocultar confirmación de contraseña' : 'Mostrar confirmación de contraseña'}
                                    >
                                        {showPassword.new ? <FaEyeSlash /> : <FaEye />}
                                    </span>
                                </div>
                                {errors.confirmNewPassword && <div className="invalid-feedback">{errors.confirmNewPassword}</div>}
                            </div>
                        </>
                    )}

                    <div className="profile-buttons">
                        <button type="submit" className="btn save-btn" disabled={isSaving || Object.keys(errors).length > 0}>
                            {isSaving ? 'Guardando...' : 'Guardar cambios'}
                        </button>
                    </div>
                </form>

                {/* Componente de alerta */}
                <Alert message={alert.message} severity={alert.severity} />
            </div>
        </div>
    );
}