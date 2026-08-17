import React, { useState, useEffect, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
} from "@tanstack/react-table";
import {
  RiSearchLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiSettings2Line,
  RiDownload2Line,
  RiFilePdfLine,
  RiPrinterLine,
} from "react-icons/ri";

const DataTable = ({
  columns,
  data,
  globalSearchPlaceholder = "Buscar...",
  onExportPdf,
  onPrint,
  enableExports = true,
  storageKey,
}) => {
  const resolvedStorageKey = useMemo(() => {
    if (storageKey) return storageKey;
    if (typeof window !== "undefined") {
      return `datatable:${window.location.pathname}`;
    }
    return "datatable:default";
  }, [storageKey]);

  const getStoredState = (key, fallback) => {
    if (typeof window === "undefined") return fallback;
    try {
      const saved = window.localStorage.getItem(`${resolvedStorageKey}:${key}`);
      return saved ? JSON.parse(saved) : fallback;
    } catch {
      return fallback;
    }
  };

  const setStoredState = (key, value) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        `${resolvedStorageKey}:${key}`,
        JSON.stringify(value),
      );
    } catch {
      // Ignorar errores de almacenamiento
    }
  };

  const [globalFilter, setGlobalFilter] = useState(() =>
    getStoredState("globalFilter", ""),
  );
  const [sorting, setSorting] = useState(() => getStoredState("sorting", []));
  const [columnVisibility, setColumnVisibility] = useState(() =>
    getStoredState("columnVisibility", {}),
  );
  const [pagination, setPagination] = useState(() =>
    getStoredState("pagination", { pageIndex: 0, pageSize: 10 }),
  );
  const [showColSettings, setShowColSettings] = useState(false);

  useEffect(() => {
    setStoredState("globalFilter", globalFilter);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [globalFilter, resolvedStorageKey]);

  useEffect(() => {
    setStoredState("sorting", sorting);
  }, [sorting, resolvedStorageKey]);

  useEffect(() => {
    setStoredState("columnVisibility", columnVisibility);
  }, [columnVisibility, resolvedStorageKey]);

  useEffect(() => {
    setStoredState("pagination", pagination);
  }, [pagination, resolvedStorageKey]);

  useEffect(() => {
    const saveScrollPosition = () => {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `${resolvedStorageKey}:scroll`,
          String(window.scrollY),
        );
      }
    };

    window.addEventListener("scroll", saveScrollPosition, { passive: true });
    return () => window.removeEventListener("scroll", saveScrollPosition);
  }, [resolvedStorageKey]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedScroll = window.sessionStorage.getItem(
        `${resolvedStorageKey}:scroll`,
      );
      if (savedScroll) {
        window.requestAnimationFrame(() =>
          window.scrollTo(0, Number(savedScroll)),
        );
      }
    }
  }, [resolvedStorageKey, data]);

  const table = useReactTable({
    data,
    columns,
    state: {
      globalFilter,
      sorting,
      columnVisibility,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const exportToCsv = () => {
    const visibleCols = table
      .getVisibleLeafColumns()
      .filter((col) => col.id !== "acciones");
    const headers = visibleCols.map((col) =>
      typeof col.columnDef.header === "string" ? col.columnDef.header : col.id,
    );

    const escapeCsvValue = (value) => {
      const text = value === null || value === undefined ? "" : String(value);
      const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replaceAll('"', '""')}"`;
    };

    const rows = table.getFilteredRowModel().rows.map((row) =>
      visibleCols.map((col) => row.getValue(col.id)),
    );
    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsvValue).join(","))
      .join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reporte_exportado_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card-premium p-2 p-sm-3 p-md-4">
      {/* Barra de Control Superior */}
      <div className="d-flex flex-column flex-md-row flex-wrap align-items-stretch align-items-md-center justify-content-between gap-2 gap-md-3 mb-3 mb-md-4">
        {/* Buscador */}
        <div
          className="position-relative flex-grow-1 w-100 w-md-auto"
          style={{ maxWidth: "360px" }}
        >
          <span className="position-absolute top-50 start-0 translate-middle-y ps-3 text-secondary">
            <RiSearchLine />
          </span>
          <input
            type="text"
            className="form-control ps-5"
            placeholder={globalSearchPlaceholder}
            value={globalFilter ?? ""}
            onChange={(e) => setGlobalFilter(e.target.value)}
            style={{ fontSize: "0.95rem" }}
          />
        </div>

        {/* Acciones de Tabla */}
        <div className="d-flex flex-wrap align-items-center gap-2 w-100 w-md-auto justify-content-end">
          {enableExports && (
            <>
              <button
                onClick={exportToCsv}
                className="btn btn-outline-success btn-sm d-flex align-items-center gap-2"
                title="Exportar CSV"
              >
                <RiDownload2Line />
                <span className="d-none d-sm-inline">CSV</span>
              </button>
              {onExportPdf && (
                <button
                  onClick={onExportPdf}
                  className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2"
                  title="Exportar PDF"
                >
                  <RiFilePdfLine />
                  <span className="d-none d-sm-inline">PDF</span>
                </button>
              )}
              {onPrint && (
                <button
                  onClick={onPrint}
                  className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
                  title="Imprimir"
                >
                  <RiPrinterLine />
                  <span className="d-none d-sm-inline">Imprimir</span>
                </button>
              )}
            </>
          )}

          {/* Configuración de Columnas */}
          <div className="position-relative">
            <button
              onClick={() => setShowColSettings(!showColSettings)}
              className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2"
              title="Columnas Visibles"
            >
              <RiSettings2Line />
              <span className="d-none d-sm-inline">Columnas</span>
            </button>

            {showColSettings && (
              <div
                className="position-absolute end-0 mt-2 p-3 bg-secondary bg-opacity-10 border rounded shadow-lg"
                style={{
                  zIndex: 100,
                  minWidth: "200px",
                  backgroundColor: "var(--bg-secondary)",
                  backdropFilter: "blur(8px)",
                }}
              >
                <h6 className="fw-bold mb-2 small text-primary-emphasis">
                  Mostrar/Ocultar
                </h6>
                <div
                  style={{
                    maxHeight: "200px",
                    overflowY: "auto",
                    fontSize: "0.9rem",
                  }}
                >
                  {table.getAllLeafColumns().map((column) => {
                    if (column.id === "acciones") return null;
                    return (
                      <div key={column.id} className="form-check mb-1">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          id={`col-${column.id}`}
                          checked={column.getIsVisible()}
                          onChange={column.getToggleVisibilityHandler()}
                        />
                        <label
                          className="form-check-label small text-truncate"
                          htmlFor={`col-${column.id}`}
                          style={{ maxWidth: "140px" }}
                        >
                          {typeof column.columnDef.header === "string"
                            ? column.columnDef.header
                            : column.id}
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grid de Tabla */}
      <div className="table-responsive">
        <table className="table table-premium w-100 m-0">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{
                      cursor: header.column.getCanSort()
                        ? "pointer"
                        : "default",
                      fontSize: "0.8rem",
                      padding: "12px 12px",
                    }}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="d-flex align-items-center gap-1">
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                      {header.column.getCanSort() && (
                        <span>
                          {{
                            asc: " 🔼",
                            desc: " 🔽",
                          }[header.column.getIsSorted()] ?? " ↕️"}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      style={{ padding: "12px 12px", fontSize: "0.92rem" }}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={table.getAllLeafColumns().length}
                  className="text-center py-5 text-secondary"
                >
                  No se encontraron registros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      <div className="d-flex flex-column flex-md-row flex-wrap align-items-stretch align-items-md-center justify-content-between gap-2 mt-3 pt-3 border-top">
        <div className="d-flex flex-wrap align-items-center gap-2 small text-secondary">
          <span>Mostrar</span>
          <select
            className="form-select form-select-sm"
            style={{ width: "80px" }}
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[5, 10, 20, 50, 100].map((pageSize) => (
              <option key={pageSize} value={pageSize}>
                {pageSize}
              </option>
            ))}
          </select>
          <span>registros por página</span>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 gap-md-3">
          <span className="small text-secondary">
            Página <strong>{table.getState().pagination.pageIndex + 1}</strong>{" "}
            de <strong>{table.getPageCount() || 1}</strong>
          </span>
          <div className="btn-group">
            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <RiArrowLeftSLine />
            </button>
            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <RiArrowRightSLine />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
