import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Loader from '../components/Loader';
import Swal from 'sweetalert2';
import { 
  RiUploadCloud2Line, 
  RiFileExcelLine, 
  RiCheckDoubleLine, 
  RiErrorWarningLine,
  RiAlertLine,
  RiPlayListAddLine,
  RiDownload2Line,
  RiFileList3Line
} from 'react-icons/ri';

const ImportarExcel = () => {
  const [file, setFile] = useState(null);
  const [crearEntidades, setCrearEntidades] = useState(false);
  const [actualizarExistentes, setActualizarExistentes] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  
  // Resultado final de la importación
  const [importResult, setImportResult] = useState(null);
  
  // Historial de importaciones previas
  const [historialImportaciones, setHistorialImportaciones] = useState([]);
  const [loadingHistorial, setLoadingHistorial] = useState(true);

  const loadHistorial = async () => {
    setLoadingHistorial(true);
    try {
      const res = await api.get('/importar/historial');
      setHistorialImportaciones(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistorial(false);
    }
  };

  useEffect(() => {
    loadHistorial();
  }, []);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.xlsx') && !selectedFile.name.endsWith('.xls')) {
        Swal.fire('Archivo inválido', 'Por favor, seleccione un archivo de Excel (.xlsx o .xls).', 'error');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setImportResult(null); // limpiar resultados previos
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('crear_entidades', crearEntidades);
    formData.append('actualizar_existentes', actualizarExistentes);

    setUploading(true);
    setProgress(20);

    // Simulación de barra de progreso corta
    const interval = setInterval(() => {
      setProgress(prev => (prev < 80 ? prev + 15 : prev));
    }, 400);

    try {
      const response = await api.post('/importar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      clearInterval(interval);
      setProgress(100);
      
      const result = response.data;
      setImportResult(result);
      
      if (result.success) {
        if (result.errores_encontrados > 0) {
          Swal.fire({
            icon: 'warning',
            title: 'Importación Completada con Errores',
            text: `Se insertaron ${result.registros_insertados} registros, se actualizaron ${result.registros_actualizados} y se omitieron ${result.registros_omitidos} debido a ${result.errores_encontrados} errores.`,
            confirmButtonColor: 'var(--primary)'
          });
        } else {
          Swal.fire({
            icon: 'success',
            title: '¡Importación Exitosa!',
            text: `Se procesaron correctamente todos los registros: ${result.registros_insertados} insertados y ${result.registros_actualizados} actualizados.`,
            confirmButtonColor: 'var(--success)'
          });
        }
        setFile(null);
        loadHistorial();
      } else {
        Swal.fire('Error', result.error || 'No se pudo procesar el archivo.', 'error');
      }
    } catch (err) {
      clearInterval(interval);
      console.error(err);
      Swal.fire('Error', err.response?.data?.detail || 'Ocurrió un error inesperado al subir el archivo.', 'error');
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  // Descargar archivo con detalles de errores
  const descargarErrores = async () => {
    if (!importResult || !importResult.detalles_errores) return;
    try {
      const response = await api.post('/importar/descargar-errores', importResult.detalles_errores, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'reporte_errores_importacion.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      Swal.fire('Error', 'No se pudo generar el reporte de errores.', 'error');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="fw-bold m-0 text-primary-emphasis">Importación Masiva</h2>
        <p className="text-secondary">Carga masiva de líneas telefónicas desde plantillas Excel</p>
      </div>

      <div className="row g-4">
        {/* Panel de Subida */}
        <div className="col-12 col-lg-5">
          <div className="card-premium p-4">
            <h5 className="fw-bold mb-3 text-primary-emphasis">Cargar Plantilla</h5>
            <form onSubmit={handleImport}>
              <div 
                className="border border-dashed rounded p-5 text-center mb-4 cursor-pointer"
                style={{ 
                  borderStyle: 'dashed', 
                  borderColor: 'var(--border-color)', 
                  backgroundColor: 'var(--bg-primary)',
                  position: 'relative'
                }}
              >
                <RiUploadCloud2Line size={48} className="text-primary mb-3" />
                <h6 className="fw-bold m-0 text-primary-emphasis">
                  {file ? file.name : 'Arrastre su archivo Excel aquí'}
                </h6>
                <span className="text-secondary small">Formatos válidos: .xlsx, .xls</span>
                <input 
                  type="file" 
                  className="position-absolute top-0 start-0 opacity-0 h-100 w-100" 
                  style={{ cursor: 'pointer' }}
                  onChange={handleFileChange}
                  disabled={uploading}
                />
              </div>

              {/* Parámetros de Carga */}
              <div className="mb-3">
                <div className="form-check mb-2">
                  <input 
                    type="checkbox" 
                    className="form-check-input" 
                    id="chkCrear"
                    checked={crearEntidades}
                    onChange={(e) => setCrearEntidades(e.target.checked)}
                    disabled={uploading}
                  />
                  <label className="form-check-label small fw-semibold" htmlFor="chkCrear">
                    Crear automáticamente entidades faltantes (Operadoras, Ciudades, Planes)
                  </label>
                </div>
                <div className="form-check">
                  <input 
                    type="checkbox" 
                    className="form-check-input" 
                    id="chkAct"
                    checked={actualizarExistentes}
                    onChange={(e) => setActualizarExistentes(e.target.checked)}
                    disabled={uploading}
                  />
                  <label className="form-check-label small fw-semibold" htmlFor="chkAct">
                    Actualizar registros existentes si el número ya existe
                  </label>
                </div>
              </div>

              {uploading && (
                <div className="progress mb-4" style={{ height: '8px' }}>
                  <div 
                    className="progress-bar progress-bar-striped progress-bar-animated bg-primary" 
                    role="progressbar" 
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              )}

              <button 
                type="submit" 
                className="btn btn-primary w-100 d-flex align-items-center justify-content-center gap-2"
                disabled={!file || uploading}
              >
                <RiFileExcelLine />
                <span>Procesar Archivo</span>
              </button>
            </form>
          </div>
        </div>

        {/* Resumen del Resultado */}
        <div className="col-12 col-lg-7">
          {importResult ? (
            <div className="card-premium p-4">
              <h5 className="fw-bold mb-4 text-primary-emphasis">Resultado del Procesamiento</h5>
              
              <div className="row g-3 text-center mb-4">
                <div className="col-6 col-sm-3">
                  <div className="p-3 border rounded bg-success bg-opacity-10 text-success">
                    <span className="small d-block text-secondary text-uppercase fw-semibold">Insertados</span>
                    <h3 className="fw-bold m-0 mt-1">{importResult.registros_insertados}</h3>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="p-3 border rounded bg-primary bg-opacity-10 text-primary">
                    <span className="small d-block text-secondary text-uppercase fw-semibold">Actualizados</span>
                    <h3 className="fw-bold m-0 mt-1">{importResult.registros_actualizados}</h3>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="p-3 border rounded bg-secondary bg-opacity-10 text-secondary">
                    <span className="small d-block text-secondary text-uppercase fw-semibold">Omitidos</span>
                    <h3 className="fw-bold m-0 mt-1">{importResult.registros_omitidos}</h3>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className={`p-3 border rounded ${importResult.errores_encontrados > 0 ? 'bg-danger bg-opacity-10 text-danger' : 'bg-success bg-opacity-10 text-success'}`}>
                    <span className="small d-block text-secondary text-uppercase fw-semibold">Errores</span>
                    <h3 className="fw-bold m-0 mt-1">{importResult.errores_encontrados}</h3>
                  </div>
                </div>
              </div>

              {importResult.errores_encontrados > 0 && (
                <div>
                  <div className="d-flex align-items-center justify-content-between mb-3">
                    <h6 className="fw-bold text-danger m-0 d-flex align-items-center gap-2">
                      <RiAlertLine />
                      <span>Detalle de Errores Encontrados</span>
                    </h6>
                    <button onClick={descargarErrores} className="btn btn-outline-danger btn-sm d-flex align-items-center gap-2">
                      <RiDownload2Line />
                      <span>Descargar Detalle</span>
                    </button>
                  </div>

                  <div className="table-responsive" style={{ maxHeight: '250px', border: '1px solid var(--border-color)', borderRadius: '6px' }}>
                    <table className="table table-sm table-premium m-0 text-start" style={{ fontSize: '0.85rem' }}>
                      <thead className="position-sticky top-0 bg-primary">
                        <tr>
                          <th>Fila</th>
                          <th>Columna</th>
                          <th>Descripción de Error</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importResult.detalles_errores.map((err, i) => (
                          <tr key={i}>
                            <td className="fw-bold text-secondary">Fila {err.fila}</td>
                            <td className="text-danger-emphasis fw-semibold">{err.columna}</td>
                            <td>{err.error}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="card-premium p-4">
              <h5 className="fw-bold mb-3 text-primary-emphasis">Historial de Importaciones</h5>
              {loadingHistorial ? (
                <Loader />
              ) : historialImportaciones.length > 0 ? (
                <div className="table-responsive" style={{ maxHeight: '350px' }}>
                  <table className="table table-premium w-100 m-0" style={{ fontSize: '0.85rem' }}>
                    <thead>
                      <tr>
                        <th>Fecha y Hora</th>
                        <th>Nombre Archivo</th>
                        <th>Insertados</th>
                        <th>Actualizados</th>
                        <th>Omitidos</th>
                        <th>Usuario</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historialImportaciones.map(hist => (
                        <tr key={hist.id}>
                          <td>{new Date(hist.fecha_hora).toLocaleString()}</td>
                          <td className="fw-semibold text-primary">{hist.nombre_archivo}</td>
                          <td className="text-success">{hist.registros_insertados}</td>
                          <td className="text-primary">{hist.registros_actualizados}</td>
                          <td className="text-secondary">{hist.registros_omitidos}</td>
                          <td>{hist.usuario?.nombre} {hist.usuario?.apellido}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-5 text-secondary">No hay importaciones registradas.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImportarExcel;
