import React from 'react';

const Loader = ({ fullPage = false }) => {
  const spinner = (
    <div className="d-flex flex-column align-items-center justify-content-center">
      <div className="spinner-border text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
        <span className="visually-hidden">Cargando...</span>
      </div>
      <span className="mt-3 text-secondary fw-semibold">Cargando datos...</span>
    </div>
  );

  if (fullPage) {
    return (
      <div 
        className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
        style={{ 
          backgroundColor: 'var(--bg-primary)', 
          zIndex: 9999,
          transition: 'all 0.3s ease'
        }}
      >
        {spinner}
      </div>
    );
  }

  return <div className="py-5">{spinner}</div>;
};

export default Loader;
