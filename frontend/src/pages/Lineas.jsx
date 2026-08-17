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

const Lineas = () => {
  const { hasRole } = useAuth();
  const [data, setData] = useState([]);
  const [operadoras, setOperadoras] = useState([]);
  const [ciudades, setCiudades] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [empleados, setEmpleados] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectSearch, setSelectSearch] = useState({
    operadora: "",
    ciudad: "",
    plan: "",
    empleado: "",
    equipo: "",
  });

  // Estados para Modal de Adjuntos
  const [showAttachModal, setShowAttachModal] = useState(false);
  const [selectedLinea, setSelectedLinea] = useState(null);
  const [adjuntos, setAdjuntos] = useState([]);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm();

  // Watch operadora_id to filter plans dynamically
  const selectedOperadoraId = watch("operadora_id");
  const selectedEmpleadoId = watch("empleado_id");

  const isEditable = hasRole(["Administrador", "Supervisor"]);
  const isAdmin = hasRole(["Administrador"]);

  const assignedEmployeeIds = useMemo(() => {
    const ids = new Set();
    data.forEach((linea) => {
      if (linea.empleado_id && linea.id !== editingId) {
        ids.add(linea.empleado_id);
      }
    });
    return ids;
  }, [data, editingId]);

  const filteredPlanes = useMemo(() => {
    return !selectedOperadoraId
      ? []
      : planes.filter((p) => p.operadora_id === parseInt(selectedOperadoraId));
  }, [planes, selectedOperadoraId]);

  const filteredEmpleados = useMemo(() => {
    const term = selectSearch.empleado.toLowerCase();
    const selectedId = selectedEmpleadoId ? parseInt(selectedEmpleadoId) : null;

    return empleados.filter((emp) => {
      const matchesText = `${emp.nombre} ${emp.apellido} ${emp.cargo || ""}`
        .toLowerCase()
        .includes(term);
      if (!matchesText) return false;
      if (selectedId && emp.id === selectedId) return true;
      return !assignedEmployeeIds.has(emp.id);
    });
  }, [
    empleados,
    selectSearch.empleado,
    selectedEmpleadoId,
    assignedEmployeeIds,
  ]);

  const filteredEquipos = useMemo(() => {
    const term = selectSearch.equipo.toLowerCase();
    return equipos.filter((eq) => {
      const matchesText = `${eq.marca} ${eq.modelo} ${eq.imei || ""}`
        .toLowerCase()
        .includes(term);
      return matchesText;
    });
  }, [equipos, selectSearch.equipo]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resLines, resOps, resCiudades, resPlanes, resEmps, resEq] =
        await Promise.all([
          api.get("/lineas"),
          api.get("/operadoras"),
          api.get("/ciudades"),
          api.get("/planes"),
          api.get("/empleados"),
          api.get("/equipos"),
        ]);
      setData(resLines.data);
      setOperadoras(resOps.data);
      setCiudades(resCiudades.data);
      setPlanes(resPlanes.data);
      setEmpleados(resEmps.data);
      setEquipos(resEq.data);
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

  // Autocompletar megas, minutos, sms y costo cuando el usuario selecciona un plan
  // Autocompletar megas, minutos, sms y costo cuando el usuario selecciona un plan
  const handlePlanChange = (e) => {
    const planId = parseInt(e.target.value);
    const plan = planes.find((p) => p.id === planId);
    if (plan) {
      setValue("costo_mensual", plan.costo);
      setValue("megas_asignados", plan.megas);
      setValue("minutos", plan.minutos);
      setValue("sms", plan.sms);
    } else {
      setValue("costo_mensual", 0);
      setValue("megas_asignados", 0);
      setValue("minutos", 0);
      setValue("sms", 0);
    }
  };

  // Autocompletar departamento y país de acuerdo a la ciudad seleccionada
  const handleCiudadChange = (e) => {
    const ciudadId = parseInt(e.target.value);
    const ciudad = ciudades.find((c) => c.id === ciudadId);
    if (ciudad) {
      setValue("departamento", ciudad.departamento);
      setValue("pais", ciudad.pais);
    }
  };

  const handleSelectSearchChange = (field, value) => {
    setSelectSearch((prev) => ({ ...prev, [field]: value }));
  };

  const resetSelectSearch = () => {
    setSelectSearch({
      operadora: "",
      ciudad: "",
      plan: "",
      empleado: "",
      equipo: "",
    });
  };

  const openAddModal = () => {
    reset({
      numero: "",
      iccid: "",
      operadora_id: operadoras[0]?.id || "",
      estado: "Vigente",
      ciudad_id: ciudades[0]?.id || "",
      departamento: ciudades[0]?.departamento || "",
      pais: ciudades[0]?.pais || "Bolivia",
      plan_id: "",
      costo_mensual: 0,
      gasto_reserva: 30.0,
      saldo_disponible: 0,
      credito: 0,
      megas_asignados: 0,
      minutos: 0,
      sms: 0,
      empleado_id: "",
      equipo_id: "",
      fecha_alta: new Date().toISOString().split("T")[0],
      fecha_asignacion: "",
      factura: "",
      contrato: "",
      observaciones: "",
      notas: "",
    });
    setEditingId(null);
    resetSelectSearch();
    setShowModal(true);
  };

  const openEditModal = (linea) => {
    reset({
      numero: linea.numero,
      iccid: linea.iccid,
      operadora_id: linea.operadora_id,
      estado: linea.estado,
      ciudad_id: linea.ciudad_id,
      departamento: linea.departamento || "",
      pais: linea.pais,
      plan_id: linea.plan_id,
      costo_mensual: linea.costo_mensual,
      gasto_reserva: linea.gasto_reserva || 30.0,
      saldo_disponible: linea.saldo_disponible,
      credito: linea.credito,
      megas_asignados: linea.megas_asignados,
      minutos: linea.minutos,
      sms: linea.sms,
      empleado_id: linea.empleado_id || "",
      equipo_id: linea.equipo_id || "",
      fecha_alta: linea.fecha_alta || "",
      fecha_asignacion: linea.fecha_asignacion || "",
      fecha_devolucion: linea.fecha_devolucion || "",
      fecha_baja: linea.fecha_baja || "",
      factura: linea.factura || "",
      contrato: linea.contrato || "",
      observaciones: linea.observaciones || "",
      notas: linea.notas || "",
    });
    setEditingId(linea.id);
    resetSelectSearch();
    setShowModal(true);
  };

  const onSubmit = async (formData) => {
    try {
      const cleanedData = {
        ...formData,
        operadora_id: parseInt(formData.operadora_id),
        ciudad_id: parseInt(formData.ciudad_id),
        plan_id: parseInt(formData.plan_id),
        costo_mensual: parseFloat(formData.costo_mensual),
        gasto_reserva: parseFloat(formData.gasto_reserva || 30.0),
        saldo_disponible: parseFloat(formData.saldo_disponible || 0),
        credito: parseFloat(formData.credito || 0),
        megas_asignados: parseInt(formData.megas_asignados || 0),
        minutos: parseInt(formData.minutos || 0),
        sms: parseInt(formData.sms || 0),
        empleado_id: formData.empleado_id
          ? parseInt(formData.empleado_id)
          : null,
        equipo_id: formData.equipo_id ? parseInt(formData.equipo_id) : null,
        fecha_alta: formData.fecha_alta || null,
        fecha_asignacion: formData.fecha_asignacion || null,
        fecha_devolucion: formData.fecha_devolucion || null,
        fecha_baja: formData.fecha_baja || null,
      };

      if (editingId) {
        await api.put(`/lineas/${editingId}`, cleanedData);
        Swal.fire("¡Éxito!", "Línea actualizada con éxito.", "success");
      } else {
        await api.post("/lineas", cleanedData);
        Swal.fire("¡Éxito!", "Línea creada con éxito.", "success");
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      Swal.fire(
        "Error",
        err.response?.data?.detail || "No se pudo guardar la línea.",
        "error",
      );
    }
  };

  const handleDelete = (id, numero) => {
    Swal.fire({
      title: "¿Está seguro?",
      text: `Eliminará físicamente la línea telefónica '${numero}'. Esta acción no se puede deshacer.`,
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
          await api.delete(`/lineas/${id}`);
          Swal.fire("¡Eliminado!", "La línea ha sido eliminada.", "success");
          loadData();
        } catch (err) {
          Swal.fire(
            "Error",
            err.response?.data?.detail || "No se pudo eliminar la línea.",
            "error",
          );
        }
      }
    });
  };

  // Cargar adjuntos de la línea
  const openAttachManager = async (linea) => {
    setSelectedLinea(linea);
    setShowAttachModal(true);
    setUploading(true);
    try {
      const res = await api.get(`/lineas/${linea.id}/adjuntos`);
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
      await api.post(`/lineas/${selectedLinea.id}/adjuntos`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const res = await api.get(`/lineas/${selectedLinea.id}/adjuntos`);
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
        accessorKey: "numero",
        header: "Número",
        id: "numero",
        cell: ({ row }) => (
          <span className="fw-semibold text-primary">
            {row.original.numero}
          </span>
        ),
      },
      {
        accessorKey: "iccid",
        header: "ICCID / SIM",
        id: "iccid",
      },
      {
        accessorFn: (row) => row.operadora?.nombre || "",
        header: "Operadora",
        id: "operadora",
      },
      {
        accessorFn: (row) => row.plan?.nombre || "",
        header: "Plan",
        id: "plan",
      },
      {
        accessorKey: "costo_mensual",
        header: "Costo Plan",
        id: "costo_mensual",
        cell: ({ row }) =>
          `${parseFloat(row.original.costo_mensual).toFixed(2)} Bs.`,
      },
      {
        accessorKey: "gasto_reserva",
        header: "Gasto Reserva",
        id: "gasto_reserva",
        cell: ({ row }) =>
          `${parseFloat(row.original.gasto_reserva || 30.0).toFixed(2)} Bs.`,
      },
      {
        id: "costo_total",
        header: "Costo Total",
        accessorFn: (row) =>
          parseFloat(row.costo_mensual || 0) +
          parseFloat(row.gasto_reserva || 0),
        cell: ({ row }) =>
          `${(parseFloat(row.original.costo_mensual || 0) + parseFloat(row.original.gasto_reserva || 30.0)).toFixed(2)} Bs.`,
      },
      {
        accessorFn: (row) => row.ciudad?.nombre || "",
        header: "Ciudad",
        id: "ciudad",
      },
      {
        accessorFn: (row) =>
          row.empleado
            ? `${row.empleado.nombre} ${row.empleado.apellido}`
            : "Disponible",
        header: "Empleado Asignado",
        id: "empleado",
        cell: ({ row }) =>
          row.original.empleado
            ? `${row.original.empleado.nombre} ${row.original.empleado.apellido}`
            : "Disponible",
      },
      {
        accessorFn: (row) =>
          row.equipo ? `${row.equipo.marca} ${row.equipo.modelo}` : "Ninguno",
        header: "Equipo Asociado",
        id: "equipo",
        cell: ({ row }) =>
          row.original.equipo
            ? `${row.original.equipo.marca} ${row.original.equipo.modelo}`
            : "Ninguno",
      },
      {
        accessorKey: "estado",
        header: "Estado",
        id: "estado",
        cell: ({ row }) => {
          let badgeColor = "bg-secondary";
          if (row.original.estado === "Vigente") badgeColor = "bg-success";
          if (row.original.estado === "Corte temporal")
            badgeColor = "bg-warning text-dark";
          if (row.original.estado === "Retirado") badgeColor = "bg-danger";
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
                  handleDelete(row.original.id, row.original.numero)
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
            Líneas Telefónicas
          </h2>
          <p className="text-secondary">
            Inventario completo y asignación de números celulares corporativos
          </p>
        </div>
        {isEditable && (
          <button
            onClick={openAddModal}
            className="btn btn-primary d-flex align-items-center gap-2"
          >
            <RiAddLine />
            <span>Agregar Línea</span>
          </button>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          globalSearchPlaceholder="Buscar por número, usuario, plan, operadora..."
          storageKey="lineas"
        />
      )}

      {/* Modal Editor */}
      {showModal && (
        <div
          className="modal show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-xl">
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
                  {editingId ? "Editar Línea" : "Agregar Línea"}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit(onSubmit)}>
                <div
                  className="modal-body"
                  style={{
                    maxHeight: "calc(100vh - 200px)",
                    overflowY: "auto",
                  }}
                >
                  <div className="row g-3">
                    <h6 className="fw-bold text-primary border-bottom pb-2">
                      Información de Conectividad
                    </h6>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Número Telefónico
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: 76000000"
                        {...register("numero", {
                          required: "El número es obligatorio",
                        })}
                      />
                      {errors.numero && (
                        <span className="text-danger small">
                          {errors.numero.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        ICCID (SIM)
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="ej: 89591..."
                        {...register("iccid", {
                          required: "El ICCID es obligatorio",
                        })}
                      />
                      {errors.iccid && (
                        <span className="text-danger small">
                          {errors.iccid.message}
                        </span>
                      )}
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Operadora
                      </label>
                      <select
                        className="form-select"
                        {...register("operadora_id", {
                          required: "La operadora es obligatoria",
                        })}
                      >
                        <option value="">Seleccione Operadora</option>
                        {operadoras.map((op) => (
                          <option key={op.id} value={op.id}>
                            {op.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <h6 className="fw-bold text-primary border-bottom pb-2 mt-4">
                      Ubicación y Plan
                    </h6>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">Ciudad</label>
                      <select
                        className="form-select"
                        {...register("ciudad_id", {
                          required: "La ciudad es obligatoria",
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
                      <label className="form-label small fw-bold">
                        Departamento
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        readOnly
                        {...register("departamento")}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">País</label>
                      <input
                        type="text"
                        className="form-control"
                        readOnly
                        {...register("pais")}
                      />
                    </div>

                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Plan Contratado
                      </label>
                      <select
                        className="form-select"
                        {...register("plan_id", {
                          required: "El plan es obligatorio",
                          onChange: handlePlanChange,
                        })}
                      >
                        <option value="">Seleccione Plan</option>
                        {filteredPlanes.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre} ({p.costo} Bs.)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Costo Plan (Bs)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control bg-light"
                        readOnly={true}
                        {...register("costo_mensual", {
                          required: "Costo mensual es obligatorio",
                        })}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Gasto Reserva (Bs)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control"
                        {...register("gasto_reserva", {
                          required: "Gasto de reserva es obligatorio",
                        })}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-bold">
                        Estado de la Línea
                      </label>
                      <select className="form-select" {...register("estado")}>
                        <option value="Vigente">Vigente</option>
                        <option value="Corte temporal">Corte temporal</option>
                        <option value="Retirado">Retirado</option>
                      </select>
                    </div>

                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Megas Asignados
                      </label>
                      <input
                        type="number"
                        className="form-control bg-light"
                        readOnly={true}
                        {...register("megas_asignados")}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Minutos
                      </label>
                      <input
                        type="number"
                        className="form-control bg-light"
                        readOnly={true}
                        {...register("minutos")}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">SMS</label>
                      <input
                        type="number"
                        className="form-control bg-light"
                        readOnly={true}
                        {...register("sms")}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Saldo Disponible (Bs)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control bg-light"
                        readOnly={true}
                        {...register("saldo_disponible")}
                      />
                    </div>

                    <h6 className="fw-bold text-primary border-bottom pb-2 mt-4">
                      Asignaciones de Activos
                    </h6>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Empleado Asignado
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm mb-2"
                        placeholder="Buscar empleado"
                        value={selectSearch.empleado}
                        onChange={(e) =>
                          handleSelectSearchChange("empleado", e.target.value)
                        }
                      />
                      <select
                        className="form-select"
                        {...register("empleado_id")}
                      >
                        <option value="">Disponible</option>
                        {filteredEmpleados.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.nombre} {e.apellido} ({e.cargo || "Sin cargo"})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Equipo Asociado
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-sm mb-2"
                        placeholder="Buscar equipo"
                        value={selectSearch.equipo}
                        onChange={(e) =>
                          handleSelectSearchChange("equipo", e.target.value)
                        }
                      />
                      <select
                        className="form-select"
                        {...register("equipo_id")}
                      >
                        <option value="">Ninguno</option>
                        {filteredEquipos.map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.marca} {eq.modelo} (IMEI: {eq.imei})
                          </option>
                        ))}
                      </select>
                    </div>

                    <h6 className="fw-bold text-primary border-bottom pb-2 mt-4">
                      Fechas y Documentación
                    </h6>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Fecha de Alta
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        {...register("fecha_alta")}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Fecha de Asignación
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        {...register("fecha_asignacion")}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Fecha de Devolución
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        {...register("fecha_devolucion")}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-bold">
                        Fecha de Baja
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        {...register("fecha_baja")}
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Nº Factura
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("factura")}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-bold">
                        Nº Contrato
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        {...register("contrato")}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold">
                        Observaciones
                      </label>
                      <textarea
                        className="form-control"
                        rows="2"
                        {...register("observaciones")}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-bold">
                        Notas Adicionales
                      </label>
                      <textarea
                        className="form-control"
                        rows="2"
                        {...register("notes")}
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
      {showAttachModal && selectedLinea && (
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
                  Adjuntos: Línea {selectedLinea.numero}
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
                    No se han subido archivos adjuntos para esta línea.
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

export default Lineas;
