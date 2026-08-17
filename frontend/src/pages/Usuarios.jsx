import React, { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { EMAIL_DOMAIN, normalizeCompanyEmail } from "../config/branding";
import Swal from "sweetalert2";
import { useForm } from "react-hook-form";
import {
  RiAddLine,
  RiEditLine,
  RiDeleteBin7Line,
  RiUserLine,
} from "react-icons/ri";

const Usuarios = () => {
  const { hasRole } = useAuth();
  const [data, setData] = useState([]);
  const [ciudades, setCiudades] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm();

  const isEditable = hasRole(["Administrador", "Supervisor"]);
  const isAdmin = hasRole(["Administrador"]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resUsers, resCiudades, resAreas] = await Promise.all([
        api.get("/usuarios"),
        api.get("/ciudades"),
        api.get("/areas"),
      ]);
      setData(resUsers.data);
      setCiudades(resCiudades.data);
      setAreas(resAreas.data);
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "No se pudieron cargar los datos", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const jefesDisponibles = useMemo(() => {
    // Excluir al propio usuario que se está editando para evitar circularidad
    return data.filter((u) => u.id !== editingId);
  }, [data, editingId]);

  const openAddModal = () => {
    reset({
      nombre: "",
      apellido: "",
      email: "",
      password: "",
      cargo: "",
      area_id: "",
      ciudad_id: ciudades[0]?.id || "",
      departamento: ciudades[0]?.departamento || "",
      centro_costo: "",
      jefe_inmediato_id: "",
      estado: "Activo",
      roles: ["Consulta"],
    });
    setEditingId(null);
    setShowModal(true);
  };

  const openEditModal = (user) => {
    reset({
      nombre: user.nombre,
      apellido: user.apellido,
      email: user.email,
      password: "", // no mostrar la contraseña actual
      cargo: user.cargo || "",
      area_id: user.area_id || "",
      ciudad_id: user.ciudad_id || "",
      departamento: user.departamento || "",
      centro_costo: user.centro_costo || "",
      jefe_inmediato_id: user.jefe_inmediato_id || "",
      estado: user.estado,
      roles: user.roles.map((r) => r.nombre),
    });
    setEditingId(user.id);
    setShowModal(true);
  };

  const onSubmit = async (formData) => {
    try {
      const email = normalizeCompanyEmail(formData.email);
      const cleanedData = {
        ...formData,
        email,
        area_id: formData.area_id ? parseInt(formData.area_id) : null,
        ciudad_id: formData.ciudad_id ? parseInt(formData.ciudad_id) : null,
        jefe_inmediato_id: formData.jefe_inmediato_id
          ? parseInt(formData.jefe_inmediato_id)
          : null,
        roles: Array.isArray(formData.roles)
          ? formData.roles
          : [formData.roles],
      };

      if (!cleanedData.password) {
        delete cleanedData.password; // no enviar si está vacío en edición
      }

      if (editingId) {
        await api.put(`/usuarios/${editingId}`, cleanedData);
        Swal.fire("¡Éxito!", "Usuario actualizado con éxito.", "success");
      } else {
        await api.post("/usuarios", cleanedData);
        Swal.fire("¡Éxito!", "Usuario creado con éxito.", "success");
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      Swal.fire(
        "Error",
        err.response?.data?.detail || "No se pudo guardar el usuario.",
        "error",
      );
    }
  };

  const handleDelete = (id, nombre, email) => {
    Swal.fire({
      title: "¿Está seguro?",
      text: `Eliminará al usuario '${nombre}' (${email}). Físicamente se removerá de la base de datos.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
      background: "var(--bg-secondary)",
      color: "var(--text-primary)",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.delete(`/usuarios/${id}`);
          Swal.fire("¡Eliminado!", "El usuario ha sido eliminado.", "success");
          loadData();
        } catch (err) {
          Swal.fire(
            "Error",
            err.response?.data?.detail || "No se pudo eliminar el usuario.",
            "error",
          );
        }
      }
    });
  };

  const columns = useMemo(
    () => [
      {
        accessorFn: (row) => `${row.nombre} ${row.apellido}`,
        id: "nombre_completo",
        header: "Nombre Completo",
        cell: ({ row }) => `${row.original.nombre} ${row.original.apellido}`,
      },
      {
        accessorKey: "email",
        header: "Correo Electrónico",
        id: "email",
      },
      {
        accessorKey: "cargo",
        header: "Cargo",
        id: "cargo",
      },
      {
        accessorFn: (row) => row.area?.nombre || "-",
        header: "Área",
        id: "area",
      },
      {
        accessorFn: (row) => row.ciudad?.nombre || "No asignada",
        header: "Ciudad",
        id: "ciudad",
        cell: ({ row }) => row.original.ciudad?.nombre || "No asignada",
      },
      {
        accessorKey: "centro_costo",
        header: "C. Costo",
        id: "centro_costo",
      },
      {
        id: "roles",
        header: "Roles",
        cell: ({ row }) => (
          <div className="d-flex gap-1 flex-wrap">
            {row.original.roles.map((r) => (
              <span
                key={r.id}
                className="badge bg-secondary"
                style={{ fontSize: "0.7rem" }}
              >
                {r.nombre}
              </span>
            ))}
          </div>
        ),
      },
      {
        accessorKey: "estado",
        header: "Estado",
        id: "estado",
        cell: ({ row }) => (
          <span
            className={`badge ${row.original.estado === "Activo" ? "bg-success" : "bg-danger"}`}
          >
            {row.original.estado}
          </span>
        ),
      },
      {
        id: "acciones",
        header: "Acciones",
        cell: ({ row }) => (
          <div className="d-flex gap-2">
            {isEditable && (
              <button
                onClick={() => openEditModal(row.original)}
                className="btn btn-sm btn-outline-primary"
                title="Editar"
              >
                <RiEditLine />
              </button>
            )}
            {isAdmin && (
              <button
                onClick={() =>
                  handleDelete(
                    row.original.id,
                    `${row.original.nombre} ${row.original.apellido}`,
                    row.original.email,
                  )
                }
                className="btn btn-sm btn-outline-danger"
                title="Eliminar"
              >
                <RiDeleteBin7Line />
              </button>
            )}
          </div>
        ),
      },
    ],
    [isEditable, isAdmin],
  );

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h2 className="fw-bold m-0 text-primary-emphasis">Usuarios</h2>
          <p className="text-secondary">
            Directorio de personal y asignación de roles
          </p>
        </div>
        {isEditable && (
          <button
            onClick={openAddModal}
            className="btn btn-primary d-flex align-items-center gap-2"
          >
            <RiAddLine />
            <span>Agregar Usuario</span>
          </button>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          globalSearchPlaceholder="Buscar usuario..."
          storageKey="usuarios"
        />
      )}

      {/* Modal Bootstrap */}
      {showModal && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div
              className="modal-content"
              style={{
                backgroundColor: "var(--bg-secondary)",
                color: "var(--text-primary)",
                borderColor: "var(--border-color)",
              }}
            >
              <div className="modal-header border-bottom border-secondary border-opacity-25">
                <h5 className="modal-title fw-bold">
                  {editingId ? "Editar Usuario" : "Agregar Usuario"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit(onSubmit)}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">Nombre</label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("nombre", {
                          required: "El nombre es obligatorio",
                        })}
                      />
                      {errors.nombre && (
                        <span className="text-danger small">
                          {errors.nombre.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Apellido
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("apellido", {
                          required: "El apellido es obligatorio",
                        })}
                      />
                      {errors.apellido && (
                        <span className="text-danger small">
                          {errors.apellido.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Correo Electrónico
                      </label>
                      <input
                        type="text"
                        className="form-control"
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
                      {errors.email && (
                        <span className="text-danger small">
                          {errors.email.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Contraseña{" "}
                        {editingId &&
                          "(Opcional - Dejar en blanco para no cambiar)"}
                      </label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="••••••••"
                        {...register("password", {
                          required: !editingId
                            ? "La contraseña es obligatoria"
                            : false,
                        })}
                      />
                      {errors.password && (
                        <span className="text-danger small">
                          {errors.password.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">Cargo</label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("cargo")}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">Área</label>
                      <select
                        className="form-select"
                        {...register("area_id")}
                      >
                        <option value="">Seleccione Área</option>
                        {areas.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Centro de Costo
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("centro_costo")}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">Ciudad</label>
                      <select
                        className="form-select"
                        {...register("ciudad_id")}
                      >
                        <option value="">Seleccione Ciudad</option>
                        {ciudades.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Departamento de Residencia
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: Santa Cruz"
                        {...register("departamento")}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Jefe Inmediato
                      </label>
                      <select
                        className="form-select"
                        {...register("jefe_inmediato_id")}
                      >
                        <option value="">Sin Jefe Directo</option>
                        {jefesDisponibles.map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.nombre} {j.apellido}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">Estado</label>
                      <select className="form-select" {...register("estado")}>
                        <option value="Activo">Activo</option>
                        <option value="Inactivo">Inactivo</option>
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-bold">
                        Roles de Acceso
                      </label>
                      <div className="d-flex gap-3 mt-1">
                        {["Administrador", "Supervisor", "Consulta"].map(
                          (roleName) => (
                            <div key={roleName} className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                id={`role-${roleName}`}
                                value={roleName}
                                {...register("roles", {
                                  required: "Debe seleccionar al menos un rol",
                                })}
                              />
                              <label
                                className="form-check-label small"
                                htmlFor={`role-${roleName}`}
                              >
                                {roleName}
                              </label>
                            </div>
                          ),
                        )}
                      </div>
                      {errors.roles && (
                        <span className="text-danger small d-block mt-1">
                          {errors.roles.message}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-top border-secondary border-opacity-25">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Guardar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Usuarios;
