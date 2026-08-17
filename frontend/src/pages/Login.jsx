import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import {
  RiSmartphoneLine,
  RiMailLine,
  RiLockPasswordLine,
  RiEyeLine,
  RiEyeOffLine,
} from "react-icons/ri";

import api from "../services/api";
import {
  APP_NAME,
  COMPANY_NAME,
  EMAIL_DOMAIN,
  normalizeCompanyEmail,
} from "../config/branding";

const Login = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (data) => {
    setSubmitting(true);
    const email = normalizeCompanyEmail(data.email);
    const result = await login(email, data.password);
    setSubmitting(false);

    if (result.success) {
      Swal.fire({
        icon: "success",
        title: "¡Bienvenido!",
        text: "Sesión iniciada con éxito.",
        timer: 1500,
        showConfirmButton: false,
        background: "var(--bg-secondary)",
        color: "var(--text-primary)",
      });
      navigate("/", { replace: true });
    } else {
      Swal.fire({
        icon: "error",
        title: "Error de ingreso",
        text: result.error,
        background: "var(--bg-secondary)",
        color: "var(--text-primary)",
        confirmButtonColor: "var(--primary)",
      });
    }
  };

  const recoverPassword = async () => {
    const result = await Swal.fire({
      title: "Recuperar contraseña",
      input: "email",
      inputLabel: "Correo corporativo",
      showCancelButton: true,
      confirmButtonText: "Enviar enlace",
      cancelButtonText: "Cancelar",
    });
    if (!result.value) return;
    try {
      const response = await api.post("/auth/recover-password", { email: result.value });
      await Swal.fire("Solicitud recibida", response.data.message, "success");
    } catch (error) {
      await Swal.fire("No disponible", error.response?.data?.detail || "No se pudo solicitar la recuperación.", "error");
    }
  };

  return (
    <div
      className="d-flex align-items-center justify-content-center min-vh-100 px-3"
      style={{
        background: "linear-gradient(135deg, #fff 0%, #ff5500 100%)",
      }}
    >
      <div
        className="card p-4 shadow-lg border-0 w-100"
        style={{
          maxWidth: "420px",
          borderRadius: "16px",
          backgroundColor: "#ff5500",
          color: "#f8fafc",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.4)",
        }}
      >
        <div className="text-center mb-4">
          <div className="mb-3 d-flex justify-content-center">
            <div
              className="rounded-circle border border-2 border-white shadow bg-white text-primary d-flex align-items-center justify-content-center"
              style={{ width: "80px", height: "80px" }}
              aria-hidden="true"
            >
              <RiSmartphoneLine size={42} />
            </div>
          </div>
          <h3 className="fw-bold m-0" style={{ color: "#ffffff" }}>
            {APP_NAME}
          </h3>
          <p className="primary-light small mt-1">
            Inventario de líneas de {COMPANY_NAME}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3">
            <label className="form-label primary-light small fw-bold">
              Correo Electrónico
            </label>
            <div className="input-group">
              <span className="input-group-text bg-light border-secondary text-secondary">
                <RiMailLine />
              </span>
              <input
                type="text"
                className="form-control bg-light border-secondary text-dark"
                placeholder={`usuario@${EMAIL_DOMAIN}`}
                {...register("email", {
                  required: "El correo es obligatorio",
                  validate: (val) => {
                    if (!val) return true;
                    const email = normalizeCompanyEmail(val);
                    const regex = /^\S+@\S+\.\S+$/;
                    return regex.test(email) || "Formato de correo inválido";
                  }
                })}
              />
            </div>
            {errors.email && (
              <div className="text-danger small mt-1">
                {errors.email.message}
              </div>
            )}
          </div>

          <div className="mb-4">
            <label className="form-label primary-light small fw-bold">
              Contraseña
            </label>
            <div className="input-group">
              <span className="input-group-text bg-light border-secondary text-secondary">
                <RiLockPasswordLine />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                className="form-control bg-light border-secondary text-dark"
                placeholder="••••••••"
                {...register("password", {
                  required: "La contraseña es obligatoria",
                })}
              />
              <button
                type="button"
                className="btn btn-light border-secondary text-secondary"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <RiEyeOffLine /> : <RiEyeLine />}
              </button>
            </div>
            {errors.password && (
              <div className="text-danger small mt-1">
                {errors.password.message}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2"
            disabled={submitting}
            style={{ backgroundColor: "#3c424b", borderColor: "#1e1f1f" }}
          >
            {submitting ? (
              <span
                className="spinner-border spinner-border-sm"
                role="status"
                aria-hidden="true"
              ></span>
            ) : null}
            <span>Ingresar</span>
          </button>
          <button type="button" className="btn btn-link text-white w-100 mt-2" onClick={recoverPassword}>
            ¿Olvidó su contraseña?
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
