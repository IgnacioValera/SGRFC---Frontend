import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const ProtectedRoute = ({ children, allowedAccountTypes }) => {
    // ASUMO que useAuth() ahora retorna 'roles' como un array
    const { isAuthenticated, roles, isLoading } = useAuth(); // CAMBIO AQUÍ
    const location = useLocation();

    if (isLoading) {
        return <div className="text-center mt-5">Cargando...</div>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/" state={{ from: location }} replace />;
    }

    // Lógica para verificar si alguno de los roles del usuario está en los roles permitidos
    if (allowedAccountTypes ) { // Asegurarse de que ambos existen
        const hasPermission = roles.some(role => allowedAccountTypes.includes(role));
        if (!hasPermission) {
            return <Navigate to="/" replace />;
        }
    } else if (allowedAccountTypes && !roles) { // Si se requieren roles pero el usuario no tiene ninguno
        return <Navigate to="/" replace />;
    }


    return children;
};
