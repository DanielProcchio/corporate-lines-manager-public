import React, { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import { useForm } from "react-hook-form";
import {
  RiAddLine,
  RiEditLine,
  RiDeleteBin7Line,
  RiMapPinLine,
} from "react-icons/ri";

const Ciudades = () => {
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

  const loadCiudades = async () => {
    setLoading(true);
    try {
      const res = await api.get("/ciudades");
      setData(res.data);
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "No se pudieron cargar las ciudades", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCiudades();
  }, []);

  const openAddModal = () => {
    reset({ nombre: "", departamento: "", pais: "Bolivia" });
    setEditingId(null);
    setShowModal(true);
  };

  const openEditModal = (ciudad) => {
    reset(ciudad);
    setEditingId(ciudad.id);
    setShowModal(true);
  };

  const onSubmit = async (formData) => {
    try {
      if (editingId) {
        await api.put(`/ciudades/${editingId}`, formData);
        Swal.fire("¡Éxito!", "Ciudad actualizada con éxito.", "success");
      } else {
        await api.post("/ciudades", formData);
        Swal.fire("¡Éxito!", "Ciudad creada con éxito.", "success");
      }
      setShowModal(false);
      loadCiudades();
    } catch (err) {
      Swal.fire(
        "Error",
        err.response?.data?.detail || "No se pudo guardar la ciudad.",
        "error",
      );
    }
  };

  const handleDelete = (id, nombre) => {
    Swal.fire({
      title: "¿Está seguro?",
      text: `Eliminará físicamente la ciudad '${nombre}'. Esta acción no se puede deshacer si tiene registros asociados.`,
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
          await api.delete(`/ciudades/${id}`);
          Swal.fire("¡Eliminado!", "La ciudad ha sido eliminada.", "success");
          loadCiudades();
        } catch (err) {
          Swal.fire(
            "Error",
            err.response?.data?.detail || "No se pudo eliminar la ciudad.",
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
        header: "Ciudad",
        id: "nombre",
      },
      {
        accessorKey: "departamento",
        header: "Departamento / Estado",
        id: "departamento",
      },
      {
        accessorKey: "pais",
        header: "País",
        id: "pais",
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
          <h2 className="fw-bold m-0 text-primary-emphasis">Ciudades</h2>
          <p className="text-secondary">
            Administración de sucursales geográficas
          </p>
        </div>
        {isEditable && (
          <button
            onClick={openAddModal}
            className="btn btn-primary d-flex align-items-center gap-2"
          >
            <RiAddLine />
            <span>Agregar Ciudad</span>
          </button>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          globalSearchPlaceholder="Buscar ciudad..."
          storageKey="ciudades"
        />
      )}

      {/* Modal Bootstrap de Creación/Edición */}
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
                  {editingId ? "Editar Ciudad" : "Agregar Ciudad"}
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
                      Nombre de la Ciudad
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="ej: La Paz"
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
                  <div className="mb-3">
                    <label className="form-label small fw-bold">
                      Departamento / Provincia / Estado
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="ej: La Paz"
                      {...register("departamento", {
                        required: "El departamento es obligatorio",
                      })}
                    />
                    {errors.departamento && (
                      <span className="text-danger small">
                        {errors.departamento.message}
                      </span>
                    )}
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-bold">País</label>
                    <input
                      type="text"
                      className="form-control"
                      {...register("pais", {
                        required: "El país es obligatorio",
                      })}
                    />
                    {errors.pais && (
                      <span className="text-danger small">
                        {errors.pais.message}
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

export default Ciudades;
