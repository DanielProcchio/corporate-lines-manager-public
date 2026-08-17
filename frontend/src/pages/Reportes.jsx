import React, { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import DataTable from "../components/DataTable";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import {
  RiFilter3Line,
  RiFileExcelLine,
  RiPrinterLine,
  RiFilePdfLine,
  RiRefreshLine,
} from "react-icons/ri";

const Reportes = () => {
  const { hasRole } = useAuth();
  const [data, setData] = useState([]);
  const [ciudades, setCiudades] = useState([]);
  const [operadoras, setOperadoras] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [areas, setAreas] = useState([]);

  // Estados de Filtros
  const [filterCiudad, setFilterCiudad] = useState("");
  const [filterOperadora, setFilterOperadora] = useState("");
  const [filterPlan, setFilterPlan] = useState("");
  const [filterEstado, setFilterEstado] = useState("");
  const [filterArea, setFilterArea] = useState("");
  const [filterCentroCosto, setFilterCentroCosto] = useState("");
  const [filterMaxCosto, setFilterMaxCosto] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [resLines, resCiudades, resOps, resPlanes, resAreas] = await Promise.all([
        api.get("/lineas"),
        api.get("/ciudades"),
        api.get("/operadoras"),
        api.get("/planes"),
        api.get("/areas"),
      ]);
      setData(resLines.data);
      setCiudades(resCiudades.data);
      setOperadoras(resOps.data);
      setPlanes(resPlanes.data);
      setAreas(resAreas.data);
    } catch (err) {
      console.error(err);
      Swal.fire(
        "Error",
        "No se pudieron cargar los datos de los reportes",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetFilters = () => {
    setFilterCiudad("");
    setFilterOperadora("");
    setFilterPlan("");
    setFilterEstado("");
    setFilterArea("");
    setFilterCentroCosto("");
    setFilterMaxCosto("");
  };

  // Centros de costo únicos
  const centrosCostoDisponibles = useMemo(() => {
    const set = new Set();
    data.forEach((item) => {
      if (item.empleado?.centro_costo) set.add(item.empleado.centro_costo);
    });
    return Array.from(set);
  }, [data]);

  // Filtrado de Datos
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      if (filterCiudad && item.ciudad_id !== parseInt(filterCiudad))
        return false;
      if (filterOperadora && item.operadora_id !== parseInt(filterOperadora))
        return false;
      if (filterPlan && item.plan_id !== parseInt(filterPlan)) return false;
      if (filterEstado && item.estado !== filterEstado) return false;
      if (filterArea && item.empleado?.area?.id !== parseInt(filterArea)) return false;
      if (filterCentroCosto && item.empleado?.centro_costo !== filterCentroCosto)
        return false;
      if (
        filterMaxCosto &&
        (parseFloat(item.costo_mensual || 0) + parseFloat(item.gasto_reserva || 30.00)) > parseFloat(filterMaxCosto)
      )
        return false;
      return true;
    });
  }, [
    data,
    filterCiudad,
    filterOperadora,
    filterPlan,
    filterEstado,
    filterArea,
    filterCentroCosto,
    filterMaxCosto,
  ]);

  // Columnas para DataTable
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
        header: "ICCID SIM",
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
          `${parseFloat(row.original.gasto_reserva || 30.00).toFixed(2)} Bs.`,
      },
      {
        id: "costo_total",
        header: "Costo Total",
        accessorFn: (row) => parseFloat(row.costo_mensual || 0) + parseFloat(row.gasto_reserva || 0),
        cell: ({ row }) =>
          `${(parseFloat(row.original.costo_mensual || 0) + parseFloat(row.original.gasto_reserva || 30.00)).toFixed(2)} Bs.`,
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
        accessorFn: (row) => row.empleado?.area?.nombre || "-",
        header: "Área",
        id: "area",
        cell: ({ row }) => row.original.empleado?.area?.nombre || "-",
      },
      {
        accessorFn: (row) => row.empleado?.centro_costo || "-",
        header: "C. Costo",
        id: "centro_costo",
        cell: ({ row }) => row.original.empleado?.centro_costo || "-",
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
          if (row.original.estado === "Retirado")
            badgeColor = "bg-danger";
          return (
            <span className={`badge ${badgeColor}`}>{row.original.estado}</span>
          );
        },
      },
    ],
    [],
  );

  // Función de impresión nativa
  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      <div className="mb-4 d-print-none">
        <h2 className="fw-bold m-0 text-primary-emphasis">
          Módulo de Reportes
        </h2>
        <p className="text-secondary">
          Filtre, analice y exporte el inventario de líneas corporativas
        </p>
      </div>

      {/* Caja de Filtros */}
      <div className="card-premium p-4 mb-4 d-print-none">
        <h5 className="fw-bold mb-3 d-flex align-items-center gap-2 text-primary-emphasis">
          <RiFilter3Line />
          <span>Filtros Avanzados</span>
        </h5>

        <div className="row g-3">
          <div className="col-12 col-sm-6 col-md-4 col-xl-3">
            <label className="form-label small fw-semibold">Ciudad</label>
            <select
              className="form-select form-select-sm"
              value={filterCiudad}
              onChange={(e) => setFilterCiudad(e.target.value)}
            >
              <option value="">Todas</option>
              {ciudades.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>


          <div className="col-12 col-sm-6 col-md-4 col-xl-3">
            <label className="form-label small fw-semibold">Plan</label>
            <select
              className="form-select form-select-sm"
              value={filterPlan}
              onChange={(e) => setFilterPlan(e.target.value)}
            >
              <option value="">Todos</option>
              {planes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.operadora.nombre})
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-6 col-md-4 col-xl-3">
            <label className="form-label small fw-semibold">Estado</label>
            <select
              className="form-select form-select-sm"
              value={filterEstado}
              onChange={(e) => setFilterEstado(e.target.value)}
            >
              <option value="">Todos</option>
              {[
                "Vigente",
                "Corte temporal",
                "Retirado",
              ].map((est) => (
                <option key={est} value={est}>
                  {est}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-6 col-md-4 col-xl-3">
            <label className="form-label small fw-semibold">Área</label>
            <select
              className="form-select form-select-sm"
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
            >
              <option value="">Todas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-6 col-md-4 col-xl-3">
            <label className="form-label small fw-semibold">
              Centro de Costo
            </label>
            <select
              className="form-select form-select-sm"
              value={filterCentroCosto}
              onChange={(e) => setFilterCentroCosto(e.target.value)}
            >
              <option value="">Todos</option>
              {centrosCostoDisponibles.map((cc) => (
                <option key={cc} value={cc}>
                  {cc}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-sm-6 col-md-4 col-xl-3">
            <label className="form-label small fw-semibold">
              Costo Máximo (Bs)
            </label>
            <input
              type="number"
              className="form-control form-control-sm"
              placeholder="ej: 300"
              value={filterMaxCosto}
              onChange={(e) => setFilterMaxCosto(e.target.value)}
            />
          </div>

          <div className="col-12 col-sm-6 col-md-4 col-xl-3 d-flex align-items-end gap-2">
            <button
              onClick={resetFilters}
              className="btn btn-outline-secondary btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            >
              <RiRefreshLine />
              <span>Limpiar</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : (
        <>
          {/* Cabecera para Impresión */}
          <div className="d-none d-print-block mb-4 text-center">
            <h2 className="fw-bold">
              Reporte de Líneas Telefónicas Corporativas
            </h2>
            <p className="text-secondary small">
              Generado el {new Date().toLocaleString()}
            </p>
            <hr />
          </div>

          <DataTable
            columns={columns}
            data={filteredData}
            onPrint={handlePrint}
            onExportPdf={handlePrint} // El PDF se maneja nativamente por la impresión de PDF del navegador
            globalSearchPlaceholder="Filtrar resultados del reporte..."
            storageKey="reportes"
          />
        </>
      )}
    </div>
  );
};

export default Reportes;
