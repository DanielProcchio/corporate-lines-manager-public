import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import Loader from './components/Loader';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Lineas = lazy(() => import('./pages/Lineas'));
const Usuarios = lazy(() => import('./pages/Usuarios'));
const Equipos = lazy(() => import('./pages/Equipos'));
const Planes = lazy(() => import('./pages/Planes'));
const Operadoras = lazy(() => import('./pages/Operadoras'));
const Ciudades = lazy(() => import('./pages/Ciudades'));
const Reportes = lazy(() => import('./pages/Reportes'));
const ImportarExcel = lazy(() => import('./pages/ImportarExcel'));
const Backups = lazy(() => import('./pages/Backups'));
const Profile = lazy(() => import('./pages/Profile'));
const Empleados = lazy(() => import('./pages/Empleados'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));

// Componente para proteger rutas basadas en autenticación y roles
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullPage={true} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.rol)) {
    return <Navigate to="/" replace />;
  }

  if (user.must_change_password && location.pathname !== '/perfil') {
    return <Navigate to="/perfil" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Suspense fallback={<Loader fullPage={true} />}>
        <Routes>
          {/* Ruta Pública de Login */}
          <Route path="/login" element={<Login />} />
          <Route path="/restablecer-password" element={<ResetPassword />} />

          {/* Rutas Privadas Protegidas */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard General */}
            <Route index element={<Dashboard />} />

            {/* CRUDs */}
            <Route path="lineas" element={<Lineas />} />
            <Route path="usuarios" element={<Usuarios />} />
            <Route path="empleados" element={<Empleados />} />
            <Route path="equipos" element={<Equipos />} />
            <Route path="planes" element={<Planes />} />
            <Route path="operadoras" element={<Operadoras />} />
            <Route path="ciudades" element={<Ciudades />} />

            {/* Reportes */}
            <Route path="reportes" element={<Reportes />} />

            {/* Importación (Admin y Supervisor) */}
            <Route 
              path="importar" 
              element={
                <ProtectedRoute allowedRoles={['Administrador', 'Supervisor']}>
                  <ImportarExcel />
                </ProtectedRoute>
              } 
            />

            {/* Base de Datos / Backups (Solo Admin) */}
            <Route 
              path="backups" 
              element={
                <ProtectedRoute allowedRoles={['Administrador']}>
                  <Backups />
                </ProtectedRoute>
              } 
            />

            {/* Perfil */}
            <Route path="perfil" element={<Profile />} />
          </Route>

          {/* Redirección por defecto */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
}

export default App;
