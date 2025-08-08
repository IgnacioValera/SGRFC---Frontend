import React, { useState } from 'react';
import { sendResetCode, resetPassword } from '../../services/ForgottenPasswordService';
import '../../App.css';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useForm } from 'react-hook-form';

export default function ForgottenPassword() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleSendCode = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setErrorMessage('');
        setSuccessMessage('');
        try {
            await sendResetCode(email);
            setSuccessMessage('¡Código enviado! Revisa tu correo electrónico.');
            setStep(2);
        } catch (error) {
            setErrorMessage(error.response?.data?.message || 'Error al enviar el código. Intenta de nuevo.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setErrorMessage('');
        setSuccessMessage('');
        if (newPassword !== confirmPassword) {
            setErrorMessage('Las contraseñas no coinciden.');
            setIsLoading(false);
            return;
        }
        try {
            await resetPassword(email, code, newPassword);
            setSuccessMessage('¡Contraseña restablecida exitosamente! Redirigiendo al login...');
            setTimeout(() => {
                window.location.href = '/login';
            }, 2000);
        } catch (error) {
            setErrorMessage(error.response?.data?.message || 'Error al restablecer la contraseña. Intenta de nuevo.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className='background-container d-flex align-items-center justify-content-center min-vh-100'>
            <div className='container'>
                <div className='row g-0 rounded-3 overflow-hidden' style={{ minHeight: '400px', minWidth: '400px' }}>
                    <div className='login-container col-12 col-md-7 col-lg-6 rounded-3 d-flex flex-column shadow-lg justify-content-center align-items-center p-5 mx-auto'>
                        <div className='w-100 text-center'>
                            <div className='mb-4'>
                                <h2>Recuperar contraseña</h2>
                                <p className="text-muted">Ingresa tu correo electrónico para recibir el código de recuperación <br/> Despues ingresa tu código y la nueva contraseña.</p>
                            </div>
                            {errorMessage && <div className='alert alert-danger mb-3'>{errorMessage}</div>}
                            {successMessage && <div className='alert alert-success mb-3'>{successMessage}</div>}
                            {step === 1 && (
                                <form onSubmit={handleSendCode} className='w-100'>
                                    <div className='form-floating mb-3 mx-auto' style={{ maxWidth: '400px' }}>
                                        <input
                                            type='email'
                                            className='form-control'
                                            id='emailInput'
                                            placeholder='name@example.com'
                                            value={email}
                                            onChange={e => setEmail(e.target.value)}
                                            required
                                        />
                                        <label htmlFor='emailInput'>Correo electrónico</label>
                                    </div>
                                    <button className='btn btn-primary btn-lg login-button' type='submit' disabled={isLoading}>
                                        {isLoading ? 'Enviando...' : 'Enviar código'}
                                    </button>
                                </form>
                            )}
                            {step === 2 && (
                                <form onSubmit={handleResetPassword} className='w-100'>
                                    <div className='form-floating mb-3 mx-auto' style={{ maxWidth: '400px' }}>
                                        <input
                                            type='text'
                                            className='form-control'
                                            id='codeInput'
                                            placeholder='Código de verificación'
                                            value={code}
                                            onChange={e => setCode(e.target.value)}
                                            required
                                        />
                                        <label htmlFor='codeInput'>Código de verificación</label>
                                    </div>
                                    <div className='form-floating mb-3 mx-auto position-relative' style={{ maxWidth: '400px' }}>
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            className='form-control'
                                            id='newPasswordInput'
                                            placeholder='Nueva contraseña'
                                            value={newPassword}
                                            onChange={e => setNewPassword(e.target.value)}
                                            required
                                        />
                                        <label htmlFor='newPasswordInput'>Nueva contraseña</label>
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
                                    </div>
                                    <div className='form-floating mb-3 mx-auto position-relative' style={{ maxWidth: '400px' }}>
                                        <input
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            className='form-control'
                                            id='confirmPasswordInput'
                                            placeholder='Confirmar nueva contraseña'
                                            value={confirmPassword}
                                            onChange={e => setConfirmPassword(e.target.value)}
                                            required
                                        />
                                        <label htmlFor='confirmPasswordInput'>Confirmar nueva contraseña</label>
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
                                    </div>
                                    <button className='btn btn-primary btn-lg login-button' type='submit' disabled={isLoading}>
                                        {isLoading ? 'Restableciendo...' : 'Restablecer contraseña'}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
