import { yupResolver } from '@hookform/resolvers/yup';
import React, { useState, useEffect } from 'react';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation } from 'react-router-dom';
import '../../App.css';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

// --- Esquema de Validación YUP para la Verificación (solo el código) ---
const schema = yup.object().shape({
    verificationCode: yup.string()
        .required('El código de verificación es obligatorio')
        .min(6, 'El código debe tener 6 dígitos')
        .max(6, 'El código debe tener 6 dígitos')
        .matches(/^\d+$/, 'El código solo puede contener números'), // Solo números
});

export default function VerifyAccount() {
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { verifyAccount } = useAuth(); // Función para verificar
    const email = location.state?.email;
    // const { login } = useAuth(); // Ya no necesitarías login aquí a menos que tu verifyAccount lo use internamente

    // Obtener el email directamente del estado de navegación o de localStorage
    let emailFromNavigation = location.state?.email;
    if (!emailFromNavigation) {
        emailFromNavigation = localStorage.getItem('verifyEmail');
    }

    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: yupResolver(schema),
        mode: 'onTouched',
        defaultValues: {
            // El email ya no es un campo del formulario, solo el código
            verificationCode: ''
        }
    });

    // --- Efecto para manejar la ausencia del email de navegación ---
    useEffect(() => {
        if (!emailFromNavigation) {
            // Si no hay email en el estado de navegación, redirigir a una página de error o al login
            setErrorMessage('Por favor, regresa a la página anterior o inicia sesión.');
            setTimeout(() => {
                navigate('/login', { replace: true }); // Redirige a login si no hay email
            }, 3000);
        }
    }, [emailFromNavigation, navigate]); // Dependencias del efecto

    // --- Lógica onSubmit para VERIFICAR el código ---
    const onSubmit = async (data) => {
        setErrorMessage('');
        setSuccessMessage('');
        setIsLoading(true);

        if (!emailFromNavigation) {
            setErrorMessage('Error: El correo electrónico para verificar no está disponible.');
            setIsLoading(false);
            return;
        }

        try {
            // Pasamos el email del estado de navegación o localStorage junto con el código del formulario
            const verified = await verifyAccount(emailFromNavigation, data.verificationCode);

            if (verified) {
                setSuccessMessage('¡Cuenta verificada exitosamente! Redirigiendo al login...');
                setTimeout(() => {
                    // Limpiar el email de localStorage justo antes de redirigir
                    localStorage.removeItem('verifyEmail');
                    navigate('/login', { replace: true });
                }, 2000);
            } else {
                setErrorMessage('El código de verificación no es válido o ha expirado.');
            }
        } catch (error) {
            console.error('Error al verificar cuenta:', error);
            setErrorMessage(error.message || 'Error al verificar tu cuenta. Por favor, inténtalo de nuevo.');
        } finally {
            setIsLoading(false);
        }
    };

    // --- Lógica para REENVIAR el código ---
    const handleResendCode = async () => {
        setErrorMessage('');
        setSuccessMessage('');
        setIsResending(true);

        if (!emailFromNavigation) {
            setErrorMessage('No es posible reenviar el código sin un correo electrónico. Por favor, intenta de nuevo desde la página de inicio de sesión.');
            setIsResending(false);
            return;
        }

        try {
            // Llamar a la función de reenvío con el email de navegación
            // Asumo que tu AuthContext tiene una función para reenviar o llamas a tu API directamente
            // Por ejemplo: await authContext.resendVerificationCode(emailFromNavigation);
            // O una llamada directa a API como se muestra en el ejemplo anterior
            await api.post('/auth/resend-code', { email: emailFromNavigation }); // Asume que 'api' está disponible globalmente o se importa

            setSuccessMessage('¡Código reenviado! Revisa tu bandeja de entrada.');
        } catch (error) {
            console.error('Error al reenviar código:', error);
            // Si el backend responde con el mensaje específico, lo mostramos personalizado
            if (
                error.response &&
                error.response.data &&
                typeof error.response.data.message === 'string' &&
                error.response.data.message.toLowerCase().includes('ya fue verificado')
            ) {
                setErrorMessage('Este correo ya fue verificado. No es necesario reenviar el código.');
            } else {
                setErrorMessage('No se pudo reenviar el código. Intenta de nuevo más tarde.');
            }
        } finally {
            setIsResending(false);
        }
    };

    // Si el email de navegación no está presente, podemos mostrar un mensaje de carga o error
    // y redirigir antes de renderizar el formulario.
    if (!emailFromNavigation) {
        return (
            <div className='background-container d-flex align-items-center justify-content-center min-vh-100'>
                <div className='text-center text-white'>
                    <p>{errorMessage || 'Cargando...'}</p>
                    {/* Puedes añadir un spinner aquí si lo deseas */}
                </div>
            </div>
        );
    }

    return (
        <div className='background-container d-flex align-items-center justify-content-center min-vh-100'>
            <div className='container'>
                <div className='row g-0 rounded-3 overflow-hidden' style={{ minHeight: '500px', minWidth: '500px' }}>
                    <div className='login-container col-12 col-md-7 col-lg-6 rounded-3 d-flex flex-column shadow-lg justify-content-center align-items-center p-5 mx-auto'>
                        <div className='w-100 text-center'>
                            <div className='mb-4'>
                                <h2>Verificar cuenta</h2>
                                {/* Mensaje actualizado para reflejar que el email ya está 'cargado' */}
                                <p className="text-muted">Hemos enviado un código a tu correo: <strong>{emailFromNavigation}</strong>. Ingresa el código a continuación.</p>
                            </div>
                            {errorMessage && <div className='alert alert-danger mb-3'>{errorMessage}</div>}
                            {successMessage && <div className='alert alert-success mb-3'>{successMessage}</div>}

                            <form onSubmit={handleSubmit(onSubmit)} className='w-100'>

                                {/* Campo de Correo Electrónico ELIMINADO del renderizado visible */}
                                {/* Ya no es un input, se usa directamente de emailFromNavigation */}

                                {/* Campo de Código de Verificación */}
                                <div className='form-floating mb-3 mx-auto' style={{ maxWidth: '500px' }}>
                                    <input
                                        type="text"
                                        className={`form-control ${errors.verificationCode ? 'is-invalid' : ''}`}
                                        id='verificationCodeInput'
                                        placeholder='XXXXXX'
                                        maxLength={6}
                                        {...register('verificationCode')}
                                    />
                                    <label htmlFor="verificationCodeInput">Código de verificación</label>
                                    {errors.verificationCode && <div className='invalid-feedback text-start'>{errors.verificationCode.message}</div>}
                                </div>

                                <div className='d-flex justify-content-between mx-auto mt-4' style={{ maxWidth: '500px' }}>
                                    {/* Botón de Verificar Cuenta */}
                                    <button
                                        className='btn btn-primary btn-lg login-button flex-grow-1 me-2'
                                        type='submit'
                                        disabled={isLoading || !emailFromNavigation} // Deshabilita si no hay email de navegación
                                    >
                                        {isLoading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                                <span className="ms-2">Verificando...</span>
                                            </>
                                        ) : 'Verificar Cuenta'}
                                    </button>

                                    {/* Botón de Reenviar Código */}
                                    <button
                                        className='btn btn-outline-primary btn-lg login-button flex-grow-1 ms-2'
                                        type='button'
                                        onClick={handleResendCode}
                                        disabled={isResending || !emailFromNavigation} // Deshabilita si no hay email de navegación
                                    >
                                        {isResending ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                                <span className="ms-2">Reenviando...</span>
                                            </>
                                        ) : 'Reenviar código'}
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