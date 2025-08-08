import { yupResolver } from '@hookform/resolvers/yup';
import React, { useState, useEffect } from 'react'; // Import useEffect
import * as yup from 'yup';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation } from 'react-router-dom'; // Import useLocation
import '../../App.css'; // Make sure this path is correct
import { useAuth } from '../../context/AuthContext'; // Import useAuth from your AuthContext
import { verifyAccount } from '../../services/VerifyAccountService'; // Import verifyAccount function
import api from '../../services/api';

// --- Esquema de Validación YUP para la Verificación ---
const schema = yup.object().shape({
    email: yup.string()
        .transform(value => value?.toLowerCase())
        .email('Ingresa un correo válido')
        .required('El correo es obligatorio')
        .matches(/^[a-zA-Z0-9._]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Ingresa un correo válido'),
    verificationCode: yup.string() // Nuevo campo para el código de verificación
        .required('El código de verificación es obligatorio')
        .min(6, 'El código debe tener 6 dígitos') // Asumiendo un código de 6 dígitos
        .max(6, 'El código debe tener 6 dígitos')
        .matches(/^\d+$/, 'El código solo puede contener números'), // Solo números
});

export default function VerifyCode() {
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState(''); // Para mensajes de éxito (ej. código reenviado)
    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false); // Para el botón de reenviar código
    const navigate = useNavigate();
    const location = useLocation(); // Hook para acceder al state de la navegación
    const { login } = useAuth(); // También necesitas login para el caso de reenvío

    const { register, handleSubmit, formState: { errors }, setValue, getValues } = useForm({
        resolver: yupResolver(schema),
        mode: 'onTouched',
        defaultValues: { // Pre-llenar el email si viene del estado de navegación
            email: location.state?.email || '',
            verificationCode: ''
        }
    });

    useEffect(() => {
        if (location.state?.email) {
            setValue('email', location.state.email);
        }
    }, [location.state?.email, setValue]);

    // --- Lógica onSubmit para VERIFICAR el código ---
    const onSubmit = async (data) => {
        setErrorMessage('');
        setSuccessMessage('');
        setIsLoading(true);
        try {
            console.log('Enviando datos para verificación:', { email: data.email, code: data.verificationCode });
            
            const result = await verifyAccount(data.email, data.verificationCode);
            
            console.log('Respuesta del servicio verifyAccount:', result);

            if (result && result.success) {
                setSuccessMessage(result.message + ' Redirigiendo al login...');

                setTimeout(() => {
                    navigate('/login', { replace: true });
                }, 2000); // 2 segundos de espera para mostrar el mensaje
            } else {
                setErrorMessage('El código de verificación no es válido o ha expirado.');
            }
        } catch (error) {
            console.error('Error en onSubmit:', error);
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
        try {
            const email = getValues('email'); // Obtener el email del campo del formulario
            if (!email) {
                setErrorMessage('Por favor, ingresa tu correo electrónico para reenviar el código.');
                return;
            }
            await api.post('/auth/resend-code', { email }); // Asume este endpoint

            setSuccessMessage('¡Código reenviado! Revisa tu bandeja de entrada.');
        } catch (error) {
            console.error('Error al reenviar código:', error);
            setErrorMessage(error.message || 'Error al reenviar el código. Inténtalo de nuevo más tarde.');
        } finally {
            setIsResending(false);
        }
    };

    return (
        <div className='background-container d-flex align-items-center justify-content-center min-vh-100'>
            <div className='container'>
                <div className='row g-0 rounded-3 overflow-hidden' style={{ minHeight: '500px', minWidth: '500px' }}>
                    <div className='login-container col-12 col-md-7 col-lg-6 rounded-3 d-flex flex-column shadow-lg justify-content-center align-items-center p-5 mx-auto'>
                        <div className='w-100 text-center'>
                            <div className='mb-4'>
                                <h2>Verificar cuenta</h2>
                                <p className="text-muted">Si tu cuenta no ha sido verificada aún <br /> ingresa tu correo electrónico para recibir el código.</p>
                            </div>
                            {errorMessage && <div className='alert alert-danger mb-3'>{errorMessage}</div>}
                            {successMessage && <div className='alert alert-success mb-3'>{successMessage}</div>}

                            <form onSubmit={handleSubmit(onSubmit)} className='w-100'>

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

                                {/* Campo de Código de Verificación */}
                                <div className='form-floating mb-3 mx-auto' style={{ maxWidth: '500px' }}>
                                    <input
                                        type="text" // Generalmente el código es texto (pueden ser números y letras)
                                        className={`form-control ${errors.verificationCode ? 'is-invalid' : ''}`}
                                        id='verificationCodeInput'
                                        placeholder='XXXXXX'
                                        maxLength={6} // Limita la entrada a 6 caracteres
                                        {...register('verificationCode')}
                                    />
                                    <label htmlFor="verificationCodeInput">Código de verificación</label>
                                    {errors.verificationCode && <div className='invalid-feedback text-start'>{errors.verificationCode.message}</div>}
                                </div>



                                <div className='d-flex justify-content-between mx-auto mt-4' style={{ maxWidth: '500px' }}> {/* <-- Nuevo contenedor flex */}
                                    {/* Botón de Verificar Cuenta */}
                                    <button
                                        className='btn btn-primary btn-lg login-button flex-grow-1 me-2' // Añadir flex-grow-1 y margen derecho
                                        type='submit'
                                        disabled={isLoading}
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
                                        className='btn btn-outline-primary btn-lg login-button flex-grow-1 ms-2' // Cambiar a outline, añadir flex-grow-1 y margen izquierdo
                                        type='button'
                                        onClick={handleResendCode}
                                        disabled={isResending}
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