import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from '../src/components/managment/Login';
import Register from '../src/components/managment/Register';
import VerifyCode from '../src/components/managment/VerifyCode';
import VerifyAccount from '../src/components/managment/VerifyAccount'
import ForgottenPassword from '../src/components/managment/ForgottenPassword';
import { ProtectedRoute } from './components/Managment/ProtectedRoute';
import EmployeeManagment from './components/RegionalUnit/EmployeeManagment';
import DataCapture from './components/RegionalUnit/DataCapture';
import RegiolanUnitProfile from './components/RegionalUnit/RegionalUnitProfile';
import RegionalUnitProfile from './components/RegionalUnit/RegionalUnitProfile';
import Summary from './components/RegionalUnit/Summary';
import Definitions from './components/RegionalUnit/Definitions';
import CapacitatorInstances from './components/RegionalUnit/CapacitatorInstances';
import EmployeeAdmin from './components/Admin/EmployeeAdmin';
import DataCaptureAdmin from './components/Admin/DataCaptureAdmin';
import AdminSummary from './components/Admin/AdminSummary';
import AdminInstances from './components/Admin/AdminInstances';
import AdminDefinitions from './components/Admin/AdminDefinitions';
import AdminUsers from './components/Admin/AdminUsers';
import AdminProfile from './components/Admin/AdminProfile';

const Dashboard = () => (
  <div style={{ padding: '20px', textAlign: 'center' }}>
    <h1>¡Bienvenido al Dashboard!</h1>
    <p>Has iniciado sesión correctamente o navegado aquí.</p>
  </div>
);


function App() {
  return (
    <AuthProvider>
      <Router> {/* Envuelve toda tu aplicación en el Router */}
        <Routes> {/* Define todas tus rutas aquí */}
          <Route path="/" element={<Login />} /> {/* Ruta principal (puede ser el login por defecto) */}
          <Route path="/login" element={<Login />} /> {/* Ruta explícita para el login */}
          <Route path="/dashboard" element={<Dashboard />} /> {/* Ruta para el dashboard */}
          <Route path="/verify-code" element={<VerifyCode />} />
          <Route path="/verify-account" element={<VerifyAccount />} />
          <Route path="/forgotten-password" element={<ForgottenPassword />} />
          {/* Aquí puedes añadir más rutas para otras páginas de tu aplicación */}
          {/* Por ejemplo, una ruta para "Recuperar contraseña" */}
          {/* <Route path="/forgot-password" element={<ForgotPassword />} /> */}

          <Route
            path="/employee-managment"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_REGIONAL_UNIT']}>
                <EmployeeManagment />
              </ProtectedRoute>
            }
          />

          <Route
            path="/data-capture"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_REGIONAL_UNIT']}>
                <DataCapture />
              </ProtectedRoute>
            }
          />

          <Route
            path="/regional-unit-profile"
            element={
              <RegionalUnitProfile allowedAccountTypes={['ROLE_REGIONAL_UNIT']}>
                <DataCapture />
              </RegionalUnitProfile>
            }
          />

          <Route
            path="/summary"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_REGIONAL_UNIT']}>
                <Summary />
              </ProtectedRoute>
            }
          />

          <Route
            path="/definitions"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_REGIONAL_UNIT']}>
                <Definitions />
              </ProtectedRoute>
            }
          />

          <Route
            path="/capacitor-instances"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_REGIONAL_UNIT']}>
                <CapacitatorInstances />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-instances"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
                <AdminInstances />
              </ProtectedRoute>
            }
          />

          <Route
            path="/employee-admin"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
                <EmployeeAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/data-capture-admin"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
                <DataCaptureAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-summary"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
                <AdminSummary />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-definitions"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
                <AdminDefinitions />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-users"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
                <AdminUsers />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-profile"
            element={
              <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
                <AdminProfile />
              </ProtectedRoute>
            }
          />

          <Route path="/register" element={
            <ProtectedRoute allowedAccountTypes={['ROLE_ADMIN']}>
              <Register />
            </ProtectedRoute>
          } />

          {/* <Route path="employee-managment" element={<EmployeeManagment/>}/> */}
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;