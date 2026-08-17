import React, { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import { useForm } from "react-hook-form";
import { RiAddLine, RiEditLine, RiDeleteBin7Line } from "react-icons/ri";

const Planes = () => {
  const { hasRole } = useAuth();
  const [data, setData] = useState([]);
  const [operadoras, setOperadoras] = useState([]);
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
      const [resPlanes, resOps] = await Promise.all([
        api.get("/planes"),
        api.get("/operadoras"),
      ]);
      setData(resPlanes.data);
      setOperadoras(resOps.data);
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

  const openAddModal = () => {
    reset({
      nombre: "",
      operadora_id: operadoras[0]?.id || "",
      costo: 0,
      megas: 0,
      minutos: 0,
      sms: 0,
      descripcion: "",
    });
    setEditingId(null);
    setShowModal(true);
  };

  const openEditModal = (plan) => {
    reset({
      nombre: plan.nombre,
      operadora_id: plan.operadora_id,
      costo: plan.costo,
      megas: plan.megas,
      minutos: plan.minutos,
      sms: plan.sms,
      descripcion: plan.descripcion,
    });
    setEditingId(plan.id);
    setShowModal(true);
  };

  const onSubmit = async (formData) => {
    try {
      const cleanedData = {
        ...formData,
        operadora_id: parseInt(formData.operadora_id),
        costo: parseFloat(formData.costo),
        megas: parseInt(formData.megas || 0),
        minutos: parseInt(formData.minutos || 0),
        sms: parseInt(formData.sms || 0),
      };

      if (editingId) {
        await api.put(`/planes/${editingId}`, cleanedData);
        Swal.fire("¡Éxito!", "Plan actualizado con éxito.", "success");
      } else {
        await api.post("/planes", cleanedData);
        Swal.fire("¡Éxito!", "Plan creado con éxito.", "success");
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      Swal.fire(
        "Error",
        err.response?.data?.detail || "No se pudo guardar el plan.",
        "error",
      );
    }
  };

  const handleDelete = (id, nombre) => {
    Swal.fire({
      title: "¿Está seguro?",
      text: `Eliminará físicamente el plan '${nombre}'.`,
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
          await api.delete(`/planes/${id}`);
          Swal.fire("¡Eliminado!", "El plan ha sido eliminado.", "success");
          loadData();
        } catch (err) {
          Swal.fire(
            "Error",
            err.response?.data?.detail || "No se pudo eliminar el plan.",
            "error",
          );
        }
      }
    });
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: "id",
        header: "ID",
        id: "id",
      },
      {
        accessorKey: "nombre",
        header: "Nombre del Plan",
        id: "nombre",
      },
      {
        accessorFn: (row) => row.operadora?.nombre || "",
        header: "Operadora",
        id: "operadora",
      },
      {
        accessorKey: "costo",
        header: "Costo Mensual",
        id: "costo",
        cell: ({ row }) => `${parseFloat(row.original.costo).toFixed(2)} Bs.`,
      },
      {
        accessorKey: "megas",
        header: "Megas",
        id: "megas",
        cell: ({ row }) =>
          row.original.megas
            ? `${(row.original.megas / 1000).toFixed(1)} GB`
            : "0 GB",
      },
      {
        accessorKey: "minutos",
        header: "Minutos",
        id: "minutos",
      },
      {
        accessorKey: "sms",
        header: "SMS",
        id: "sms",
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
                  handleDelete(row.original.id, row.original.nombre)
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
          <h2 className="fw-bold m-0 text-primary-emphasis">
            Paquetes de datos Corporativos
          </h2>
          <p className="text-secondary">
            Catálogo de tarifas y servicios móviles
          </p>
        </div>
        {isEditable && (
          <button
            onClick={openAddModal}
            className="btn btn-primary d-flex align-items-center gap-2"
          >
            <RiAddLine />
            <span>Agregar Plan</span>
          </button>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          globalSearchPlaceholder="Buscar plan..."
          storageKey="planes"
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
                  {editingId ? "Editar Plan" : "Agregar Plan"}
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
                      <label className="form-label small fw-bold">
                        Nombre del Plan
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: Plan Ilimitado Corporativo"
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
                        Operadora
                      </label>
                      <select
                        className="form-select"
                        {...register("operadora_id", {
                          required: "La operadora es obligatoria",
                        })}
                      >
                        {operadoras.map((op) => (
                          <option key={op.id} value={op.id}>
                            {op.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Costo Mensual (Bs)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control"
                        {...register("costo", {
                          required: "El costo es obligatorio",
                          min: 0,
                        })}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Megas Asignados
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="ej: 10000"
                        {...register("megas", { min: 0 })}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Minutos
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        {...register("minutos", { min: 0 })}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">SMS</label>
                      <input
                        type="number"
                        className="form-control"
                        {...register("sms", { min: 0 })}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-bold">
                        Descripción
                      </label>
                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Detalles adicionales del plan..."
                        {...register("descripcion")}
                      />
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

export default Planes;
