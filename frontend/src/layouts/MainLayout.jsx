import React, { useState } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';

const MainLayout = () => {
  const [showSidebar, setShowSidebar] = useState(false);
  const location = useLocation();

  const toggleSidebar = () => {
    setShowSidebar(!showSidebar);
  };

  // Obtener nombres amigables para Breadcrumbs
  const getBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(p => p);
    if (paths.length === 0) return [{ name: 'Dashboard', path: '/', active: true }];

    const breadcrumbs = [{ name: 'Inicio', path: '/' }];
    
    const friendlyNames = {
      'lineas': 'Líneas',
      'usuarios': 'Usuarios',
      'equipos': 'Equipos',
      'planes': 'Planes',
      'operadoras': 'Operadoras',
      'ciudades': 'Ciudades',
      'reportes': 'Reportes',
      'importar': 'Importación Excel',
      'backups': 'Copias de Seguridad',
      'perfil': 'Mi Perfil'
    };

    paths.forEach((p, index) => {
      const path = '/' + paths.slice(0, index + 1).join('/');
      const active = index === paths.length - 1;
      breadcrumbs.push({
        name: friendlyNames[p] || p,
        path,
        active
      });
    });

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <div className="d-flex">
      <Sidebar show={showSidebar} toggleSidebar={toggleSidebar} />
      
      <div className="main-wrapper flex-grow-1">
        <Navbar toggleSidebar={toggleSidebar} />
        
        {/* Contenedor del contenido */}
        <div className="container-fluid p-4">
          {/* Breadcrumbs en la parte superior */}
          <nav aria-label="breadcrumb" className="mb-4">
            <ol className="breadcrumb m-0 bg-transparent p-0">
              {breadcrumbs.map((bc, idx) => (
                <li 
                  key={idx} 
                  className={`breadcrumb-item ${bc.active ? 'active' : ''}`}
                  aria-current={bc.active ? 'page' : undefined}
                >
                  {bc.active ? (
                    bc.name
                  ) : (
                    <Link to={bc.path}>{bc.name}</Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          {/* Rutas Hijas */}
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default MainLayout;
