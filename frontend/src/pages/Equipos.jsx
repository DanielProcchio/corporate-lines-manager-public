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
  RiAttachmentLine,
  RiUploadCloud2Line,
  RiFilePdfLine,
  RiImageLine,
  RiDownload2Line,
} from "react-icons/ri";

const Equipos = () => {
  const { hasRole } = useAuth();
  const [data, setData] = useState([]);
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Estados para Modal de Adjuntos
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [selectedEq, setSelectedEq] = useState(null);
  const [adjuntos, setAdjuntos] = useState([]);
  const [uploading, setUploading] = useState(false);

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
      const [resEq, resEmps] = await Promise.all([
        api.get("/equipos"),
        api.get("/empleados"),
      ]);
      setData(resEq.data);
      setEmpleados(resEmps.data);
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
      marca: "",
      modelo: "",
      imei: "",
      numero_serie: "",
      color: "",
      memoria: "",
      ram: "",
      fecha_compra: "",
      proveedor: "",
      garantia: "",
      estado: "Disponible",
      empleado_id: "",
      observaciones: "",
    });
    setEditingId(null);
    setShowModal(true);
  };

  const openEditModal = (eq) => {
    reset({
      marca: eq.marca,
      modelo: eq.modelo,
      imei: eq.imei,
      numero_serie: eq.numero_serie,
      color: eq.color || "",
      memoria: eq.memoria || "",
      ram: eq.ram || "",
      fecha_compra: eq.fecha_compra || "",
      proveedor: eq.proveedor || "",
      garantia: eq.garantia || "",
      estado: eq.estado,
      empleado_id: eq.empleado_id || "",
      observaciones: eq.observaciones || "",
    });
    setEditingId(eq.id);
    setShowModal(true);
  };

  const onSubmit = async (formData) => {
    try {
      const cleanedData = {
        ...formData,
        empleado_id: formData.empleado_id
          ? parseInt(formData.empleado_id)
          : null,
      };

      if (editingId) {
        await api.put(`/equipos/${editingId}`, cleanedData);
        Swal.fire("¡Éxito!", "Equipo actualizado con éxito.", "success");
      } else {
        await api.post("/equipos", cleanedData);
        Swal.fire("¡Éxito!", "Equipo creado con éxito.", "success");
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      Swal.fire(
        "Error",
        err.response?.data?.detail || "No se pudo guardar el equipo.",
        "error",
      );
    }
  };

  const handleDelete = (id, marca, modelo, imei) => {
    Swal.fire({
      title: "¿Está seguro?",
      text: `Eliminará físicamente el equipo '${marca} ${modelo}' (IMEI: ${imei}). Esta acción no se puede deshacer.`,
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
          await api.delete(`/equipos/${id}`);
          Swal.fire("¡Eliminado!", "El equipo ha sido eliminado.", "success");
          loadData();
        } catch (err) {
          Swal.fire(
            "Error",
            err.response?.data?.detail || "No se pudo eliminar el equipo.",
            "error",
          );
        }
      }
    });
  };

  // Cargar adjuntos del equipo
  const openAttachManager = async (eq) => {
    setSelectedEq(eq);
    setShowAttachModal(true);
    setUploading(true);
    try {
      const res = await api.get(`/equipos/${eq.id}/adjuntos`);
      setAdjuntos(res.data);
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Error",
        "No se pudieron cargar los archivos adjuntos",
        "error",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    try {
      await api.post(`/equipos/${selectedEq.id}/adjuntos`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      // Recargar adjuntos
      const res = await api.get(`/equipos/${selectedEq.id}/adjuntos`);
      setAdjuntos(res.data);
      Swal.fire("¡Éxito!", "Archivo subido con éxito.", "success");
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Error",
        err.response?.data?.detail || "No se pudo subir el archivo.",
        "error",
      );
    } finally {
      setUploading(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        id: "modelo_completo",
        header: "Equipo Celular",
        cell: ({ row }) => `${row.original.marca} ${row.original.modelo}`,
      },
      {
        accessorKey: "imei",
        header: "IMEI",
        id: "imei",
      },
      {
        accessorKey: "numero_serie",
        header: "Nº Serie",
        id: "numero_serie",
      },
      {
        accessorFn: (row) =>
          `${row.memoria || "-"} / ${row.ram || "-"} RAM (${row.color || "-"})`,
        header: "Especificaciones",
        id: "especificaciones",
        cell: ({ row }) =>
          `${row.original.memoria || "-"} / ${row.original.ram || "-"} RAM (${row.original.color || "-"})`,
      },
      {
        accessorFn: (row) =>
          row.empleado
            ? `${row.empleado.nombre} ${row.empleado.apellido}`
            : "No asignado",
        header: "Asignado A",
        id: "empleado",
        cell: ({ row }) =>
          row.original.empleado
            ? `${row.original.empleado.nombre} ${row.original.empleado.apellido}`
            : "No asignado",
      },
      {
        accessorKey: "estado",
        header: "Estado",
        id: "estado",
        cell: ({ row }) => {
          let badgeColor = "bg-secondary";
          if (row.original.estado === "Disponible") badgeColor = "bg-success";
          if (row.original.estado === "Asignado") badgeColor = "bg-primary";
          if (row.original.estado === "En reparación")
            badgeColor = "bg-warning text-dark";
          if (["Perdido", "Robado"].includes(row.original.estado))
            badgeColor = "bg-danger";
          return (
            <span className={`badge ${badgeColor}`}>{row.original.estado}</span>
          );
        },
      },
      {
        id: "acciones",
        header: "Acciones",
        cell: ({ row }) => (
          <div className="d-flex gap-1">
            <button
              onClick={() => openAttachManager(row.original)}
              className="btn btn-sm btn-outline-info"
              title="Archivos Adjuntos"
            >
              <RiAttachmentLine />
            </button>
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
                    row.original.marca,
                    row.original.modelo,
                    row.original.imei,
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
          <h2 className="fw-bold m-0 text-primary-emphasis">
            Equipos Celulares
          </h2>
          <p className="text-secondary">
            Inventario de terminales móviles y control de asignaciones
          </p>
        </div>
        {isEditable && (
          <button
            onClick={openAddModal}
            className="btn btn-primary d-flex align-items-center gap-2"
          >
            <RiAddLine />
            <span>Agregar Equipo</span>
          </button>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          globalSearchPlaceholder="Buscar por marca, modelo, imei..."
          storageKey="equipos"
        />
      )}

      {/* Modal Editor */}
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
                  {editingId ? "Editar Equipo" : "Agregar Equipo"}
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
                      <label className="form-label small fw-bold">Marca</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: Samsung"
                        {...register("marca", {
                          required: "La marca es obligatoria",
                        })}
                      />
                      {errors.marca && (
                        <span className="text-danger small">
                          {errors.marca.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">Modelo</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: Galaxy S23"
                        {...register("modelo", {
                          required: "El modelo es obligatorio",
                        })}
                      />
                      {errors.modelo && (
                        <span className="text-danger small">
                          {errors.modelo.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        IMEI (15 dígitos)
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: 35890..."
                        {...register("imei", {
                          required: "El IMEI es obligatorio",
                        })}
                      />
                      {errors.imei && (
                        <span className="text-danger small">
                          {errors.imei.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Número de Serie
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: SN-123456"
                        {...register("numero_serie", {
                          required: "El número de serie es obligatorio",
                        })}
                      />
                      {errors.numero_serie && (
                        <span className="text-danger small">
                          {errors.numero_serie.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">Color</label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("color")}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Memoria Interna
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: 128GB"
                        {...register("memoria")}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Memoria RAM
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: 8GB"
                        {...register("ram")}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Fecha de Compra
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        {...register("fecha_compra")}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Proveedor
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("proveedor")}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Garantía
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: 1 Año"
                        {...register("garantia")}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">Estado</label>
                      <select className="form-select" {...register("estado")}>
                        <option value="Disponible">Disponible</option>
                        <option value="Asignado">Asignado</option>
                        <option value="En reparación">En reparación</option>
                        <option value="Perdido">Perdido</option>
                        <option value="Robado">Robado</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Empleado Asignado
                      </label>
                      <select
                        className="form-select"
                        {...register("empleado_id")}
                      >
                        <option value="">No Asignado</option>
                        {empleados.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.nombre} {e.apellido}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-bold">
                        Observaciones
                      </label>
                      <textarea
                        className="form-control"
                        rows="3"
                        {...register("observaciones")}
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

      {/* Modal de Carga de Adjuntos */}
      {showAttachModal && selectedEq && (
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
                  Adjuntos: {selectedEq.marca} {selectedEq.modelo} (IMEI:{" "}
                  {selectedEq.imei})
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowAttachModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                {/* Zona de Subida */}
                {isEditable && (
                  <div className="mb-4">
                    <label className="form-label small fw-bold">
                      Subir archivo (PDF o Imagen)
                    </label>
                    <div className="d-flex align-items-center gap-3">
                      <div className="position-relative overflow-hidden btn btn-outline-primary btn-sm px-3 py-2">
                        <RiUploadCloud2Line className="me-2" />
                        Seleccionar Archivo
                        <input
                          type="file"
                          className="position-absolute top-0 start-0 opacity-0 h-100 w-100"
                          style={{ cursor: "pointer" }}
                          onChange={handleFileUpload}
                          disabled={uploading}
                        />
                      </div>
                      {uploading && (
                        <span
                          className="spinner-border spinner-border-sm text-primary"
                          role="status"
                        ></span>
                      )}
                    </div>
                  </div>
                )}

                {/* Listado de archivos */}
                <h6 className="fw-bold mb-3 small text-secondary uppercase">
                  Archivos Adjuntos ({adjuntos.length})
                </h6>
                {uploading && adjuntos.length === 0 ? (
                  <Loader />
                ) : adjuntos.length > 0 ? (
                  <div className="list-group">
                    {adjuntos.map((adj) => (
                      <div
                        key={adj.id}
                        className="list-group-item bg-transparent d-flex align-items-center justify-content-between border border-secondary border-opacity-25 rounded mb-2 py-3 px-3"
                      >
                        <div className="d-flex align-items-center gap-3">
                          {adj.tipo_archivo === "PDF" ? (
                            <RiFilePdfLine size={24} className="text-danger" />
                          ) : (
                            <RiImageLine size={24} className="text-success" />
                          )}
                          <div>
                            <div className="fw-semibold text-primary-emphasis small">
                              {adj.nombre_archivo}
                            </div>
                            <div
                              className="text-secondary"
                              style={{ fontSize: "0.75rem" }}
                            >
                              Subido el{" "}
                              {new Date(adj.created_at).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <a
                          href={`${api.defaults.baseURL}/uploads/${adj.ruta_archivo}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2"
                        >
                          <RiDownload2Line />
                          <span>Descargar</span>
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-secondary">
                    No se han subido archivos adjuntos para este equipo.
                  </div>
                )}
              </div>
              <div className="modal-footer border-top border-secondary border-opacity-25">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAttachModal(false)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Equipos;
