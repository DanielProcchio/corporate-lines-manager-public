import React from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Swal from "sweetalert2";

import api from "../services/api";

const ResetPassword = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const password = watch("password");

  if (!token) return <Navigate to="/login" replace />;

  const submit = async (values) => {
    try {
      await api.post("/auth/reset-password", { token, new_password: values.password });
      await Swal.fire("Contraseña actualizada", "Ya puede iniciar sesión.", "success");
      navigate("/login", { replace: true });
    } catch (error) {
      await Swal.fire("Error", error.response?.data?.detail || "El enlace es inválido o venció.", "error");
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100 px-3 bg-light">
      <form className="card shadow border-0 p-4 w-100" style={{ maxWidth: 420 }} onSubmit={handleSubmit(submit)}>
        <h3 className="mb-4">Nueva contraseña</h3>
        <label className="form-label">Contraseña</label>
        <input type="password" className="form-control" {...register("password", { required: "Campo obligatorio", minLength: { value: 10, message: "Mínimo 10 caracteres" }, pattern: { value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, message: "Incluya mayúscula, minúscula y número" } })} />
        {errors.password && <span className="text-danger small mt-1">{errors.password.message}</span>}
        <label className="form-label mt-3">Confirmar contraseña</label>
        <input type="password" className="form-control" {...register("confirm", { validate: value => value === password || "Las contraseñas no coinciden" })} />
        {errors.confirm && <span className="text-danger small mt-1">{errors.confirm.message}</span>}
        <button className="btn btn-primary mt-4" disabled={isSubmitting}>Actualizar contraseña</button>
      </form>
    </div>
  );
};

export default ResetPassword;
