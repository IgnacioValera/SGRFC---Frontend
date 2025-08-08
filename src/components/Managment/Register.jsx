import { yupResolver } from '@hookform/resolvers/yup';
import React, { useState } from 'react';
import { createUser } from '../../services/UserService'; // Asegúrate que la ruta es correcta
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { BsChevronLeft } from 'react-icons/bs';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import '../../App.css';

// --- Esquema de Validación YUP ---
const schema = yup.object().shape({
    name: yup.string()
        .required('El nombre es obligatorio')
        .matches(/^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/, 'Solo se permiten letras y espacios'),
    email: yup.string()
        .transform(value => value?.toLowerCase())
        .email('Ingresa un correo válido')
        .required('El correo es obligatorio')
        .matches(/^[a-zA-Z0-9._]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Ingresa un correo válido'),
    password: yup.string()
        .min(6, 'La contraseña debe tener al menos 6 caracteres')
        .required('La contraseña es obligatoria'),
    confirmPassword: yup.string()
        .oneOf([yup.ref('password'), null], 'Las contraseñas no coinciden')
        .required('Confirma tu contraseña'),
    username: yup.string()
        .required('El nombre de usuario es obligatorio')
    // O si quieres guiones bajos/guiones: .matches(/^[A-Za-z0-9ÁÉÍÓÚáéíóúÑñ_-]+$/, 'Solo se permiten letras, números, guiones y guiones bajos'),
});

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState(''); // Nuevo estado para mensajes de éxito
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { logout } = useAuth();

    // Añadir `reset` a la desestructuración de useForm
    const { register, handleSubmit, formState: { errors }, reset } = useForm({
        resolver: yupResolver(schema),
        mode: 'onTouched',
    });

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const onSubmit = async (data) => {
        // Guardar el email en localStorage SIEMPRE
        localStorage.setItem('verifyEmail', data.email);
        setIsLoading(true);
        setErrorMessage('');
        setSuccessMessage('');

        try {
            const defaultRoles = ["ROLE_REGIONAL_UNIT"];

            // Extraer solo los campos necesarios
            const { name, username, email, password } = data;
            const userPayload = {
                name,
                username,
                email,
                password,
                roles: defaultRoles,
            };

            const newUser = await createUser(userPayload);

            setSuccessMessage('¡Cuenta creada exitosamente!');
            reset();

            setTimeout(() => {
                navigate('/verify-account', {
                    state: { email: data.email, roles: defaultRoles },
                });
            }, 3000);
        } catch (error) {
            let displayErrorMessage = 'Hubo un error al crear la cuenta. Intenta de nuevo más tarde.';
            if (error.response) {
                switch (error.response.status) {
                    case 403:
                        displayErrorMessage = 'Error de permisos: No tienes permisos para registrar una cuenta.';
                        break;
                    case 400:
                        displayErrorMessage = error.response.data?.message || 'El email ya está registrado.';
                        break;
                    default:
                        displayErrorMessage = `Error del servidor (${error.response.status}): Contacta al administrador.`;
                }
            } else if (error.request) {
                displayErrorMessage = 'No se pudo conectar con el servidor. Verifica tu conexión a internet.';
            } else {
                displayErrorMessage = `Error: ${error.message}`;
            }

            setErrorMessage(displayErrorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleBack = () => {
        navigate('/admin-users');
    };

    return (
        <div className='background-container d-flex align-items-center justify-content-center min-vh-100'>
            <div className='container'>
                <div className='row g-0 rounded-3 overflow-hidden' style={{ minHeight: '500px', minWidth: '500px' }}>
                    <div className='login-container col-12 col-md-7 col-lg-6 rounded-3 d-flex flex-column shadow-lg p-5 mx-auto'>
                        {/* Nuevo contenedor para el botón de regreso y el contenido */}
                        <div className="d-flex align-items-start w-100">
                            <button className="btn btn-outline-secondary mb-4" onClick={handleBack} aria-label="Regresar" style={{ marginRight: 'auto' }}>
                                <BsChevronLeft size={20} />
                            </button>
                            <div className='w-100 text-center'>
                                <div className='mb-4'>
                                    <h2>Registro de usuario</h2>
                                </div>
                                {successMessage && <div className='alert alert-success mb-3'>{successMessage}</div>} {/* Mostrar mensaje de éxito */}
                                {errorMessage && <div className='alert alert-danger mb-3'>{errorMessage}</div>} {/* Mostrar mensaje de error */}

                                <form onSubmit={handleSubmit(onSubmit)} className='w-100'>
                                    {/* Campo de Nombre completo */}
                                    <div className='form-floating mb-3 mx-auto' style={{ maxWidth: '500px' }}>
                                        <input
                                            type="text"
                                            className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                                            id='fullNameInput' // ID único
                                            placeholder='Ignacio Tapia'
                                            {...register('name')}
                                        />
                                        <label htmlFor="fullNameInput">Nombre completo</label> {/* htmlFor único */}
                                        {errors.name && <div className='invalid-feedback text-start'>{errors.name.message}</div>}
                                    </div>

                                    {/* Campo de Nombre de usuario (Unidad Regional) */}
                                    <div className='form-floating mb-3 mx-auto' style={{ maxWidth: '500px' }}>
                                        <select
                                            className={`form-select ${errors.username ? 'is-invalid' : ''}`}
                                            id='usernameSelect'
                                            {...register('username')}
                                            defaultValue=""
                                        >
                                            <option value="" disabled>Selecciona una unidad regional</option>
                                            <option value="UNIDAD REGIONAL REYNOSA">Reynosa</option>
                                            <option value="UNIDAD REGIONAL SALTILLO">Saltillo</option>
                                            <option value="UNIDAD REGIONAL MAZATLÁN">Mazatlán</option>
                                            <option value="UNIDAD REGIONAL QUERÉTARO">Querétaro</option>
                                            <option value="UNIDAD REGIONAL VERACRUZ">Veracruz</option>
                                            <option value="UNIDAD REGIONAL COATZACOALCOS">Coatzacoalcos</option>
                                            <option value="UNIDAD REGIONAL TIJUANA">Tijuana</option>
                                            <option value="UNIDAD REGIONAL HERMOSILLO">Hermosillo</option>
                                            <option value="UNIDAD REGIONAL VILLAHERMOSA">Villahermosa</option>
                                            <option value="UNIDAD REGIONAL CUERNAVACA">Cuernavaca</option>
                                            <option value="UNIDAD REGIONAL PUEBLA">Puebla</option>
                                            <option value="UNIDAD REGIONAL ESTADO DE MÉXICO">Estado de México</option>

                                            {/* Agrega más unidades según tu estructura */}
                                        </select>
                                        <label htmlFor="usernameSelect">Unidad regional</label>
                                        {errors.username && <div className='invalid-feedback text-start'>{errors.username.message}</div>}
                                    </div>

                                    {/* Campo de Correo Electrónico */}
                                    <div className='form-floating mb-3 mx-auto' style={{ maxWidth: '500px' }}>
                                        <input
                                            type="email"
                                            className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                                            id='emailInput'
                                            placeholder='name@example.com'
                                            {...register('email')}
                                        />
                                        <label htmlFor="emailInput">Correo Electrónico</label>
                                        {errors.email && <div className='invalid-feedback text-start'>{errors.email.message}</div>}
                                    </div>

                                    {/* Campo de Contraseña */}
                                    <div className='form-floating mb-3 mx-auto position-relative' style={{ maxWidth: '500px' }}>
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                                            id='passwordInput'
                                            placeholder='Contraseña'
                                            {...register('password')}
                                        />
                                        <label htmlFor="passwordInput">Contraseña</label>
                                        <span
                                            className="password-toggle-icon"
                                            onClick={() => setShowPassword(!showPassword)}
                                            style={{
                                                position: 'absolute',
                                                right: '15px',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                cursor: 'pointer',
                                                zIndex: 2,
                                            }}
                                        >
                                            {showPassword ? <FaEyeSlash /> : <FaEye />}
                                        </span>
                                        {errors.password && <div className="invalid-feedback text-start">{errors.password.message}</div>}
                                    </div>

                                    {/* Campo de Confirmar Contraseña */}
                                    <div className='form-floating mb-3 mx-auto position-relative' style={{ maxWidth: '500px' }}>
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                                            id='confirmPasswordInput'
                                            placeholder='Confirmar Contraseña'
                                            {...register('confirmPassword')}
                                        />
                                        <label htmlFor="confirmPasswordInput">Confirmar Contraseña</label>
                                        <span
                                            className="password-toggle-icon"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            style={{
                                                position: 'absolute',
                                                right: '15px',
                                                top: '50%',
                                                transform: 'translateY(-50%)',
                                                cursor: 'pointer',
                                                zIndex: 2,
                                            }}
                                        >
                                            {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                                        </span>
                                        {errors.confirmPassword && <div className="invalid-feedback text-start">{errors.confirmPassword.message}</div>}
                                    </div>

                                    <div className='d-grid gap-2 mx-auto mt-4' style={{ maxWidth: '300px' }}>
                                        <button
                                            className='btn btn-primary btn-lg login-button'
                                            type='submit'
                                            disabled={isLoading}
                                        >
                                            {isLoading ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                                    <span className="ms-2">Registrando...</span>
                                                </>
                                            ) : 'Registrarse'}
                                        </button>
                                    </div>

                                    <div className='mt-3'>
                                        <a className='login-link' href="#" onClick={handleLogout}>
                                            ¿Ya tienes una cuenta? Inicia sesión
                                        </a>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}