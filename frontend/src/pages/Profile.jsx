import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import Swal from 'sweetalert2';
import { RiShieldKeyholeLine, RiUserLine, RiUserSettingsLine } from 'react-icons/ri';

const Profile = () => {
  const { user, markPasswordChanged } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();

  const newPassword = watch('new_password');

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await api.post('/auth/change-password', {
        old_password: data.old_password,
        new_password: data.new_password
      });
      markPasswordChanged();
      Swal.fire('¡Éxito!', 'Su contraseña ha sido cambiada correctamente.', 'success');
      reset();
    } catch (err) {
      console.error(err);
      Swal.fire('Error', err.response?.data?.detail || 'No se pudo actualizar la contraseña.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="fw-bold m-0 text-primary-emphasis">Mi Perfil y Seguridad</h2>
        <p className="text-secondary">Administre la configuración de su cuenta corporativa</p>
      </div>

      <div className="row g-4">
        {/* Detalles del Perfil */}
        <div className="col-12 col-lg-6">
          <div className="card-premium p-4 h-100">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2 text-primary-emphasis">
              <RiUserSettingsLine />
              <span>Detalles del Usuario</span>
            </h5>

            <div className="d-flex align-items-center gap-3 mb-4 p-3 border rounded bg-primary bg-opacity-10 text-primary">
              <div 
                className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold"
                style={{ width: '60px', height: '60px', fontSize: '1.5rem' }}
              >
                {user?.nombre?.[0] || 'U'}{user?.apellido?.[0] || ''}
              </div>
              <div>
                <h5 className="fw-bold m-0 text-primary-emphasis">{user?.nombre_completo}</h5>
                <span className="badge bg-primary mt-1">{user?.rol}</span>
              </div>
            </div>

            <div className="row g-3">
              <div className="col-12 col-sm-6">
                <span className="small text-secondary fw-semibold">Correo Electrónico</span>
                <p className="fw-semibold mt-1 text-primary-emphasis">{user?.email}</p>
              </div>
              <div className="col-12 col-sm-6">
                <span className="small text-secondary fw-semibold">Rol Asignado</span>
                <p className="fw-semibold mt-1 text-primary-emphasis">{user?.rol}</p>
              </div>
              <div className="col-12 col-sm-6">
                <span className="small text-secondary fw-semibold">Área</span>
                <p className="fw-semibold mt-1 text-primary-emphasis">
                  {user?.area?.nombre || (typeof user?.area === 'string' ? user?.area : 'No asignada')}
                </p>
              </div>
              <div className="col-12 col-sm-6">
                <span className="small text-secondary fw-semibold">Cargo</span>
                <p className="fw-semibold mt-1 text-primary-emphasis">{user?.cargo || 'No asignado'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cambio de Contraseña */}
        <div className="col-12 col-lg-6">
          <div className="card-premium p-4 h-100">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2 text-primary-emphasis">
              <RiShieldKeyholeLine />
              <span>Cambiar Contraseña</span>
            </h5>

            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="mb-3">
                <label className="form-label small fw-bold">Contraseña Anterior</label>
                <input 
                  type="password" 
                  className="form-control"
                  placeholder="••••••••"
                  {...register('old_password', { required: 'La contraseña anterior es obligatoria' })}
                />
                {errors.old_password && <span className="text-danger small">{errors.old_password.message}</span>}
              </div>

              <div className="mb-3">
                <label className="form-label small fw-bold">Nueva Contraseña</label>
                <input 
                  type="password" 
                  className="form-control"
                    placeholder="Mínimo 10 caracteres"
                  {...register('new_password', { 
                    required: 'La nueva contraseña es obligatoria',
                    minLength: { value: 10, message: 'La contraseña debe tener mínimo 10 caracteres' },
                    pattern: { value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, message: 'Incluya mayúscula, minúscula y número' }
                  })}
                />
                {errors.new_password && <span className="text-danger small">{errors.new_password.message}</span>}
              </div>

              <div className="mb-4">
                <label className="form-label small fw-bold">Confirmar Nueva Contraseña</label>
                <input 
                  type="password" 
                  className="form-control"
                  placeholder="••••••••"
                  {...register('confirm_password', { 
                    required: 'Debe confirmar su contraseña',
                    validate: val => val === newPassword || 'Las contraseñas no coinciden'
                  })}
                />
                {errors.confirm_password && <span className="text-danger small">{errors.confirm_password.message}</span>}
              </div>

              <button 
                type="submit" 
                className="btn btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                disabled={submitting}
              >
                {submitting ? <span className="spinner-border spinner-border-sm" role="status"></span> : null}
                <span>Actualizar Contraseña</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
