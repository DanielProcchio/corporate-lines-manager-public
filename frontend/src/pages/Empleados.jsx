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
  RiUserSharedLine,
} from "react-icons/ri";

const Empleados = () => {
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
      const [resEmps, resCiudades, resAreas] = await Promise.all([
        api.get("/empleados"),
        api.get("/ciudades"),
        api.get("/areas"),
      ]);
      setData(resEmps.data);
      setCiudades(resCiudades.data);
      setAreas(resAreas.data);
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "No se pudieron cargar los datos del personal", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const jefesDisponibles = useMemo(() => {
    // Excluir al propio empleado que se está editando para evitar circularidad
    return data.filter((e) => e.id !== editingId);
  }, [data, editingId]);

  const handleCiudadChange = (e) => {
    const ciudadId = parseInt(e.target.value);
    const ciudad = ciudades.find((c) => c.id === ciudadId);
    if (ciudad) {
      setValue("departamento", ciudad.departamento);
    } else {
      setValue("departamento", "");
    }
  };

  const openAddModal = () => {
    reset({
      nombre: "",
      apellido: "",
      email: "",
      cargo: "",
      area_id: "",
      ciudad_id: ciudades[0]?.id || "",
      departamento: ciudades[0]?.departamento || "",
      centro_costo: "",
      jefe_inmediato_id: "",
      estado: "Activo",
    });
    setEditingId(null);
    setShowModal(true);
  };

  const openEditModal = (emp) => {
    reset({
      nombre: emp.nombre,
      apellido: emp.apellido,
      email: emp.email || "",
      cargo: emp.cargo || "",
      area_id: emp.area_id || "",
      ciudad_id: emp.ciudad_id || "",
      departamento: emp.departamento || "",
      centro_costo: emp.centro_costo || "",
      jefe_inmediato_id: emp.jefe_inmediato_id || "",
      estado: emp.estado,
    });
    setEditingId(emp.id);
    setShowModal(true);
  };

  const onSubmit = async (formData) => {
    try {
      const email = normalizeCompanyEmail(formData.email);
      const cleanedData = {
        ...formData,
        email: email || null,
        area_id: formData.area_id ? parseInt(formData.area_id) : null,
        ciudad_id: formData.ciudad_id ? parseInt(formData.ciudad_id) : null,
        jefe_inmediato_id: formData.jefe_inmediato_id
          ? parseInt(formData.jefe_inmediato_id)
          : null,
      };

      if (editingId) {
        await api.put(`/empleados/${editingId}`, cleanedData);
        Swal.fire("¡Éxito!", "Empleado actualizado con éxito.", "success");
      } else {
        await api.post("/empleados", cleanedData);
        Swal.fire("¡Éxito!", "Empleado creado con éxito.", "success");
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.detail || "Ocurrió un error al guardar el registro.";
      Swal.fire("Error", detail, "error");
    }
  };

  const handleDelete = async (id, name) => {
    Swal.fire({
      title: "¿Está seguro?",
      text: `Eliminará al empleado ${name} del sistema. Esto removerá su asociación de cualquier línea o equipo asignado.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await api.delete(`/empleados/${id}`);
          Swal.fire("Eliminado", "Empleado eliminado exitosamente.", "success");
          loadData();
        } catch (err) {
          console.error(err);
          const detail = err.response?.data?.detail || "No se pudo eliminar al empleado.";
          Swal.fire("Error", detail, "error");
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
        cell: ({ row }) => (
          <div className="d-flex align-items-center gap-2">
            <div
              className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center fw-bold"
              style={{ width: "36px", height: "36px", fontSize: "0.9rem" }}
            >
              {row.original.nombre[0].toUpperCase()}
              {row.original.apellido[0].toUpperCase()}
            </div>
            <div>
              <div className="fw-bold">
                {row.original.nombre} {row.original.apellido}
              </div>
              <div className="text-secondary small">{row.original.email || "Sin correo"}</div>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "cargo",
        header: "Cargo",
        id: "cargo",
        cell: ({ row }) => row.original.cargo || "-",
      },
      {
        accessorFn: (row) => row.area?.nombre || "-",
        header: "Área",
        id: "area",
        cell: ({ row }) => row.original.area?.nombre || "-",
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
        cell: ({ row }) => row.original.centro_costo || "-",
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
                    `${row.original.nombre} ${row.original.apellido}`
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
    [isEditable, isAdmin, data]
  );

  if (loading) return <Loader />;

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h2 className="fw-bold m-0 text-primary-emphasis">Listado de Personal</h2>
          <p className="text-secondary">
            Administración de empleados corporativos para asignación de activos
          </p>
        </div>
        {isEditable && (
          <button onClick={openAddModal} className="btn btn-primary d-flex align-items-center gap-2">
            <RiAddLine size={20} />
            <span>Agregar Empleado</span>
          </button>
        )}
      </div>

      <DataTable
        data={data}
        columns={columns}
        searchPlaceholder="Buscar por nombre, cargo, área..."
        storageKey="empleados_table"
      />

      {/* Modal de Creación / Edición */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content card-premium border-0">
              <div className="modal-header border-bottom border-secondary border-opacity-25 py-3">
                <h5 className="modal-title fw-bold text-primary-emphasis">
                  {editingId ? "Editar Empleado" : "Registrar Nuevo Empleado"}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>

              <form onSubmit={handleSubmit(onSubmit)}>
                <div className="modal-body p-4 row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-bold">Nombre *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej. Juan"
                      {...register("nombre", { required: "El nombre es obligatorio" })}
                    />
                    {errors.nombre && <div className="text-danger small mt-1">{errors.nombre.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-bold">Apellido *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej. Pérez"
                      {...register("apellido", { required: "El apellido es obligatorio" })}
                    />
                    {errors.apellido && <div className="text-danger small mt-1">{errors.apellido.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-bold">Correo Electrónico</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`correo@${EMAIL_DOMAIN}`}
                      {...register("email", {
                        validate: (val) => {
                          if (!val) return true;
                          const email = normalizeCompanyEmail(val);
                          const regex = /^\S+@\S+\.\S+$/;
                          return regex.test(email) || "Formato de correo inválido";
                        }
                      })}
                    />
                    {errors.email && <div className="text-danger small mt-1">{errors.email.message}</div>}
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-bold">Cargo</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej. Analista TI"
                      {...register("cargo")}
                    />
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-bold">Área / Departamento</label>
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

                  <div className="col-12 col-md-6">
                    <label className="form-label small fw-bold">Centro de Costo</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ej. CC-TEC-001"
                      {...register("centro_costo")}
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label small fw-bold">Ciudad</label>
                    <select
                      className="form-select"
                      {...register("ciudad_id", {
                        onChange: handleCiudadChange,
                      })}
                    >
                      <option value="">Seleccione Ciudad</option>
                      {ciudades.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label small fw-bold">Departamento</label>
                    <input
                      type="text"
                      className="form-control bg-light"
                      readOnly={true}
                      {...register("departamento")}
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label small fw-bold">Estado</label>
                    <select className="form-select" {...register("estado")}>
                      <option value="Activo">Activo</option>
                      <option value="Inactivo">Inactivo</option>
                    </select>
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-bold">Jefe Inmediato</label>
                    <select className="form-select" {...register("jefe_inmediato_id")}>
                      <option value="">Ninguno</option>
                      {jefesDisponibles.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.nombre} {e.apellido} ({e.cargo || "Sin cargo"})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="modal-footer border-top border-secondary border-opacity-25 py-3 px-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary d-flex align-items-center gap-2">
                    <RiUserSharedLine size={18} />
                    <span>{editingId ? "Actualizar" : "Guardar"}</span>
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

export default Empleados;
