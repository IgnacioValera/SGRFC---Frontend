import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import '../../App.css';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import 'bootstrap/dist/css/bootstrap.min.css';
import capufeLogo from '../../assets/Capacitaciones capufe.png';

const schema = yup.object().shape({
    email: yup.string()
        .transform(value => value?.toLowerCase())
        .email('Ingresa un correo válido').required('El correo es obligatorio').matches(/^[a-zA-Z0-9._]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Ingresa un correo válido'),
    password: yup.string()
        .required('La contraseña es obligatoria')
        .min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [showVerificationLink, setShowVerificationLink] = useState(false);
    const { login, isAdmin, isRegionalUnit, isAuthenticated, isLoading } = useAuth();
    const [successMessage, setSuccessMessage] = useState('');
    const navigate = useNavigate();

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: yupResolver(schema),
        mode: 'onTouched',
    });

    React.useEffect(() => {
        if (!isLoading && isAuthenticated) {
            setSuccessMessage('¡Inicio de sesión exitoso! Redirigiendo...');
            const timer = setTimeout(() => {
                if (isAdmin) {
                    navigate('/employee-admin');
                } else if (isRegionalUnit) {
                    navigate('/employee-managment');
                } else {
                    navigate('/employee-managment');
                }
            }, 1200);
            return () => clearTimeout(timer);
        }
    }, [isAuthenticated, isAdmin, isRegionalUnit, isLoading, navigate]);

    if (isLoading) {
        return (
            <div className="background-container d-flex align-items-center justify-content-center min-vh-100">
                <div className="text-center text-white">
                    <div className="spinner-border" role="status">
                        <span className="visually-hidden">Cargando...</span>
                    </div>
                    <div className="mt-3">Cargando...</div>
                </div>
            </div>
        );
    }

    if (isAuthenticated) {
        return (
            <div className="background-container d-flex align-items-center justify-content-center min-vh-100">
                <div className="text-center text-white">
                    <div className="spinner-border" role="status">
                        <span className="visually-hidden">Redirigiendo...</span>
                    </div>
                    <div className="mt-3">Redirigiendo...</div>
                </div>
            </div>
        );
    }

    const onSubmit = async (data) => {
        setSuccessMessage('');
        setErrorMessage('');
        setShowVerificationLink(false);
        try {
            await login(data.email, data.password);
        } catch (error) {
            console.error('Error capturado en Login.jsx:', error);
            setErrorMessage(error.message || 'Error al iniciar sesión.');
            if (error.isVerificationError) {
                setShowVerificationLink(true);
            }
        }
    };

    const handleRegisterClick = (e) => {
        e.preventDefault();
        navigate('/register');
    };

    const handleVerifyAccountClick = (e) => {
        e.preventDefault();
        navigate('/verify-code', { state: { email: register('email').value } });
    };

    const handleForgotPasswordClick = (e) => {
        e.preventDefault();
        navigate('/forgotten-password');
    };

    return (
        <div className="background-container d-flex align-items-center justify-content-center min-vh-100">
            <div className='container'>
                <div className='row g-0'>
                    <div className='col-md-4 d-none d-md-flex rounded-start align-items-center justify-content-center' style={{ backgroundColor: '#f0f0f0' }}>
                        <img src={capufeLogo} className="img-fluid rounded-start" alt="Capacitaciones CAPUFE" />
                    </div>
                    <div className='login-container col-12 col-md-8 rounded-end d-flex flex-column justify-content-center align-items-center p-4 p-md-5'>
                        <div className='w-100 text-center'>
                            <div className='mb-4'>
                                <h2>Inicio de sesión</h2>
                            </div>
                            {errorMessage && (
                                <div className="alert alert-danger mb-3">
                                    {errorMessage}
                                    {showVerificationLink && (
                                        <div>
                                            <a
                                                className="d-block mt-2 text-decoration-underline"
                                                href="#"
                                                onClick={handleVerifyAccountClick}
                                            >
                                                Verificar cuenta ahora
                                            </a>
                                        </div>
                                    )}
                                </div>
                            )}
                            {successMessage && <div className='alert alert-success mb-3'>{successMessage}</div>}
                            <form onSubmit={handleSubmit(onSubmit)} className="w-100">
                                <div className='form-floating mb-3 mx-auto col-12 col-sm-10 col-md-8 col-lg-8'>
                                    <input
                                        type='email'
                                        className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                                        id='emailInput'
                                        placeholder='name@example.com'
                                        {...register('email')}
                                    />
                                    <label htmlFor="emailInput">Correo Electrónico</label>
                                    {errors.email && <div className="invalid-feedback text-start">{errors.email.message}</div>}
                                </div>
                                <div className='form-floating mb-3 mx-auto position-relative col-12 col-sm-10 col-md-8 col-lg-8'>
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
                                <div className='d-flex justify-content-center mb-4 mx-auto col-12 col-sm-10 col-md-8 col-lg-6'>
                                    <a className='login-link' href="#!" onClick={handleForgotPasswordClick}>¿Olvidaste tu contraseña? Recuperar contraseña</a>
                                </div>
                                <div className='d-grid gap-2 mx-auto col-12 col-sm-8 col-md-6 col-lg-4'>
                                    <button
                                        className='btn btn-primary btn-lg login-button'
                                        type='submit'
                                    >
                                        Iniciar sesión
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}