import React, { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import { useForm } from "react-hook-form";
import { RiAddLine, RiEditLine, RiDeleteBin7Line } from "react-icons/ri";

const Operadoras = () => {
  const { hasRole } = useAuth();
  const [data, setData] = useState([]);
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

  const loadOperadoras = async () => {
    setLoading(true);
    try {
      const res = await api.get("/operadoras");
      setData(res.data);
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "No se pudieron cargar las operadoras", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOperadoras();
  }, []);

  const openAddModal = () => {
    reset({ nombre: "" });
    setEditingId(null);
    setShowModal(true);
  };

  const openEditModal = (op) => {
    reset(op);
    setEditingId(op.id);
    setShowModal(true);
  };

  const onSubmit = async (formData) => {
    try {
      if (editingId) {
        await api.put(`/operadoras/${editingId}`, formData);
        Swal.fire("¡Éxito!", "Operadora actualizada con éxito.", "success");
      } else {
        await api.post("/operadoras", formData);
        Swal.fire("¡Éxito!", "Operadora creada con éxito.", "success");
      }
      setShowModal(false);
      loadOperadoras();
    } catch (err) {
      Swal.fire(
        "Error",
        err.response?.data?.detail || "No se pudo guardar la operadora.",
        "error",
      );
    }
  };

  const handleDelete = (id, nombre) => {
    Swal.fire({
      title: "¿Está seguro?",
      text: `Eliminará físicamente la operadora '${nombre}' y todos sus planes asociados.`,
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
          await api.delete(`/operadoras/${id}`);
          Swal.fire(
            "¡Eliminado!",
            "La operadora ha sido eliminada.",
            "success",
          );
          loadOperadoras();
        } catch (err) {
          Swal.fire(
            "Error",
            err.response?.data?.detail || "No se pudo eliminar la operadora.",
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
        header: "Nombre de la Operadora",
        id: "nombre",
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
          <h2 className="fw-bold m-0 text-primary-emphasis">Operadoras</h2>
          <p className="text-secondary">
            Administración de compañías telefónicas
          </p>
        </div>
        {isEditable && (
          <button
            onClick={openAddModal}
            className="btn btn-primary d-flex align-items-center gap-2"
          >
            <RiAddLine />
            <span>Agregar Operadora</span>
          </button>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          globalSearchPlaceholder="Buscar operadora..."
          storageKey="operadoras"
        />
      )}

      {/* Modal Bootstrap */}
      {showModal && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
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
                  {editingId ? "Editar Operadora" : "Agregar Operadora"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit(onSubmit)}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label small fw-bold">
                      Nombre de la Operadora
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="ej: Tigo"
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

export default Operadoras;
