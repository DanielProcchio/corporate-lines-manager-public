import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { RiMenuLine, RiSunLine, RiMoonLine, RiUser3Line } from "react-icons/ri";

const Navbar = ({ toggleSidebar }) => {
  const { user } = useAuth();
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"));
  };

  const getRoleBadgeClass = (rol) => {
    switch (rol) {
      case "Administrador":
        return "bg-danger";
      case "Supervisor":
        return "bg-warning text-dark";
      default:
        return "bg-info text-white";
    }
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-custom px-3 px-md-4 d-flex align-items-center justify-content-between">
      <div className="d-flex align-items-center gap-2 gap-md-3">
        <button
          className="btn btn-outline-secondary d-lg-none"
          onClick={toggleSidebar}
          aria-label="Toggle Navigation"
        >
          <RiMenuLine />
        </button>
        <span className="navbar-brand m-0 h5 fw-bold d-none d-sm-inline-block text-primary">
          Panel de Control
        </span>
      </div>

      <div className="d-flex align-items-center gap-2 gap-md-3">
        {/* Switch Tema Claro/Oscuro */}
        <button
          onClick={toggleTheme}
          className="btn btn-link text-secondary p-2"
          style={{ textDecoration: "none" }}
          title={`Cambiar a modo ${theme === "light" ? "oscuro" : "claro"}`}
        >
          {theme === "light" ? (
            <RiMoonLine size={20} />
          ) : (
            <RiSunLine size={20} className="text-warning" />
          )}
        </button>

        {/* Info Usuario */}
        {user && (
          <div className="d-flex align-items-center gap-2 border-start ps-3">
            <div className="d-flex flex-column text-end d-none d-lg-flex">
              <span
                className="fw-semibold text-primary-emphasis"
                style={{ fontSize: "0.9rem" }}
              >
                {user.nombre_completo}
              </span>
              <span
                className={`badge ${getRoleBadgeClass(user.rol)} align-self-end`}
                style={{ fontSize: "0.65rem", padding: "3px 6px" }}
              >
                {user.rol}
              </span>
            </div>
            <div
              className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: "40px", height: "40px" }}
            >
              <RiUser3Line size={20} />
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
