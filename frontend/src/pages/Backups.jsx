import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Loader from '../components/Loader';
import Swal from 'sweetalert2';
import { 
  RiDatabase2Line, 
  RiDownload2Line, 
  RiRefreshLine,
  RiAddLine,
  RiShieldCheckLine
} from 'react-icons/ri';

const Backups = () => {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadBackups = async () => {
    setLoading(true);
    try {
      const res = await api.get('/backup');
      setBackups(res.data);
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'No se pudieron listar las copias de seguridad.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBackups();
  }, []);

  const createBackup = async () => {
    setGenerating(true);
    Swal.fire({
      title: 'Generando Copia de Seguridad...',
      text: 'Por favor espere mientras exportamos la base de datos.',
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    try {
      await api.post('/backup');
      Swal.close();
      Swal.fire('¡Éxito!', 'Copia de seguridad creada correctamente.', 'success');
      loadBackups();
    } catch (err) {
      Swal.close();
      console.error(err);
      Swal.fire('Error', err.response?.data?.detail || 'No se pudo crear el backup.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h2 className="fw-bold m-0 text-primary-emphasis">Copias de Seguridad (Backups)</h2>
          <p className="text-secondary">Resguarde la información en copias cifradas y verificadas</p>
        </div>
        <div className="d-flex gap-2">
          <button onClick={loadBackups} className="btn btn-outline-secondary d-flex align-items-center gap-2">
            <RiRefreshLine />
            <span>Refrescar</span>
          </button>
          <button onClick={createBackup} className="btn btn-primary d-flex align-items-center gap-2" disabled={generating}>
            <RiAddLine />
            <span>Crear Copia Nueva</span>
          </button>
        </div>
      </div>

      <div className="row g-4">
        {/* Panel de Estado */}
        <div className="col-12 col-lg-4">
          <div className="card-premium p-4 text-center">
            <RiDatabase2Line size={64} className="text-primary mb-3" />
            <h5 className="fw-bold text-primary-emphasis">Resguardo Activo</h5>
            <p className="text-secondary small mt-2">
              Las copias de seguridad de la base de datos se almacenan de forma local en el servidor. 
              Se cifran con AES-256, se verifican con pg_restore y se conservan durante 30 días.
            </p>
            <div className="alert alert-success d-flex align-items-center gap-2 text-start mt-4">
              <RiShieldCheckLine size={24} />
              <span className="small">Los respaldos permanecen en este servidor; descargue copias críticas a un lugar seguro.</span>
            </div>
          </div>
        </div>

        {/* Listado de archivos */}
        <div className="col-12 col-lg-8">
          <div className="card-premium p-4">
            <h5 className="fw-bold mb-4 text-primary-emphasis">Archivos Disponibles</h5>
            
            {loading ? (
              <Loader />
            ) : backups.length > 0 ? (
              <div className="list-group">
                {backups.map((bak, idx) => (
                  <div 
                    key={idx} 
                    className="list-group-item bg-transparent d-flex align-items-center justify-content-between border border-secondary border-opacity-25 rounded mb-2 py-3 px-3 animate-fade-in"
                  >
                    <div className="d-flex align-items-center gap-3">
                      <RiDatabase2Line size={24} className="text-primary" />
                      <div>
                        <div className="fw-semibold text-primary-emphasis small">{bak.filename}</div>
                        <div className="text-secondary" style={{ fontSize: '0.75rem' }}>
                          Tamaño: {formatBytes(bak.size_bytes)} | Creado: {new Date(bak.created_at).toLocaleString()}
                          {bak.verified ? ' | Verificado' : ' | Sin verificar'}
                        </div>
                      </div>
                    </div>
                    <a 
                      href={`${api.defaults.baseURL || '/api'}/backup/download/${encodeURIComponent(bak.filename)}`}
                      className="btn btn-outline-primary btn-sm d-flex align-items-center gap-2"
                    >
                      <RiDownload2Line />
                      <span>Descargar</span>
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-5 text-secondary">No se han encontrado copias de seguridad registradas.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Backups;
