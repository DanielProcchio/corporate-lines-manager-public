import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  RiDashboardLine,
  RiSmartphoneLine,
  RiUserLine,
  RiComputerLine,
  RiFileList3Line,
  RiBuilding4Line,
  RiDatabaseLine,
  RiFileExcelLine,
  RiUserSettingsLine,
  RiLogoutBoxRLine,
  RiMapPinLine,
  RiContactsLine,
} from "react-icons/ri";

import { APP_NAME } from "../config/branding";

const Sidebar = ({ show, toggleSidebar }) => {
  const { logout, hasRole } = useAuth();

  const handleLinkClick = () => {
    if (window.innerWidth < 992) {
      toggleSidebar();
    }
  };

  return (
    <div className={`sidebar-wrapper ${show ? "show" : ""}`}>
      <div className="d-flex flex-column align-items-center justify-content-center py-4 border-bottom border-secondary border-opacity-25 px-3 gap-2">
        <div
          className="rounded-circle border border-2 border-secondary shadow-sm bg-white text-primary d-flex align-items-center justify-content-center"
          style={{ width: "55px", height: "55px" }}
          aria-hidden="true"
        >
          <RiSmartphoneLine size={30} />
        </div>
        <h5 className="m-0 text-white fw-bold text-center">{APP_NAME}</h5>
      </div>

      <div className="flex-grow-1 py-3 overflow-y-auto">
        <div
          className="px-3 mb-2 text-uppercase text-light fw-semibold"
          style={{ fontSize: "0.7rem" }}
        >
          General
        </div>
        <NavLink to="/" end className="sidebar-link" onClick={handleLinkClick}>
          <RiDashboardLine />
          <span>Dashboard</span>
        </NavLink>

        <div
          className="px-3 mt-4 mb-2 text-uppercase text-light fw-semibold"
          style={{ fontSize: "0.7rem" }}
        >
          Administración
        </div>
        <NavLink
          to="/lineas"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiSmartphoneLine />
          <span>Líneas</span>
        </NavLink>
        <NavLink
          to="/usuarios"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiUserLine />
          <span>Usuarios</span>
        </NavLink>
        <NavLink
          to="/empleados"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiContactsLine />
          <span>Personal</span>
        </NavLink>
        <NavLink
          to="/equipos"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiComputerLine />
          <span>Equipos</span>
        </NavLink>
        <NavLink
          to="/planes"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiFileList3Line />
          <span>Planes</span>
        </NavLink>
        <NavLink
          to="/operadoras"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiBuilding4Line />
          <span>Operadoras</span>
        </NavLink>
        <NavLink
          to="/ciudades"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiMapPinLine />
          <span>Ciudades</span>
        </NavLink>

        <div
          className="px-3 mt-4 mb-2 text-uppercase text-light fw-semibold"
          style={{ fontSize: "0.7rem" }}
        >
          Herramientas
        </div>
        <NavLink
          to="/reportes"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiFileList3Line />
          <span>Reportes</span>
        </NavLink>

        {hasRole(["Administrador", "Supervisor"]) && (
          <NavLink
            to="/importar"
            className="sidebar-link"
            onClick={handleLinkClick}
          >
            <RiFileExcelLine />
            <span>Importación Excel</span>
          </NavLink>
        )}

        {hasRole(["Administrador"]) && (
          <NavLink
            to="/backups"
            className="sidebar-link"
            onClick={handleLinkClick}
          >
            <RiDatabaseLine />
            <span>Backups</span>
          </NavLink>
        )}

        <div
          className="px-3 mt-4 mb-2 text-uppercase text-ligth fw-semibold"
          style={{ fontSize: "0.7rem" }}
        >
          Usuario
        </div>
        <NavLink
          to="/perfil"
          className="sidebar-link"
          onClick={handleLinkClick}
        >
          <RiUserSettingsLine />
          <span>Perfil y Seguridad</span>
        </NavLink>
      </div>

      <div className="p-3 border-top border-secondary border-opacity-25">
        <button
          onClick={logout}
          className="btn btn-outline-danger w-100 d-flex align-items-center justify-content-center gap-2"
        >
          <RiLogoutBoxRLine />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
