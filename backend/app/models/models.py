from datetime import datetime, date
from decimal import Decimal
from typing import List, Optional
from sqlalchemy import String, Integer, Numeric, DateTime, Date, ForeignKey, Text, Table, Column
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.database import Base

# Tabla de asociación para muchos-a-muchos entre Usuarios y Roles
usuario_rol = Table(
    "usuarios_roles",
    Base.metadata,
    Column("usuario_id", Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True),
    Column("rol_id", Integer, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True)
)

class Role(Base):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relación con Usuarios
    usuarios: Mapped[List["Usuario"]] = relationship(
        secondary=usuario_rol, back_populates="roles"
    )


class Area(Base):
    __tablename__ = "areas"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    descripcion: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relaciones
    usuarios: Mapped[List["Usuario"]] = relationship("Usuario", back_populates="area")
    empleados: Mapped[List["Empleado"]] = relationship("Empleado", back_populates="area")


class Ciudad(Base):
    __tablename__ = "ciudades"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), index=True)
    departamento: Mapped[str] = mapped_column(String(100))
    pais: Mapped[str] = mapped_column(String(100), default="Bolivia")

    # Auditoría
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, onupdate=datetime.utcnow, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relaciones
    usuarios: Mapped[List["Usuario"]] = relationship("Usuario", back_populates="ciudad", foreign_keys="[Usuario.ciudad_id]")
    empleados: Mapped[List["Empleado"]] = relationship("Empleado", back_populates="ciudad", foreign_keys="[Empleado.ciudad_id]")
    lineas: Mapped[List["Linea"]] = relationship("Linea", back_populates="ciudad")


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), index=True)
    apellido: Mapped[str] = mapped_column(String(100), index=True)
    email: Mapped[str] = mapped_column(String(150), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    cargo: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    area_id: Mapped[Optional[int]] = mapped_column(ForeignKey("areas.id", ondelete="SET NULL"), nullable=True)
    ciudad_id: Mapped[Optional[int]] = mapped_column(ForeignKey("ciudades.id", ondelete="SET NULL"), nullable=True)
    departamento: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    centro_costo: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    jefe_inmediato_id: Mapped[Optional[int]] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True)
    estado: Mapped[str] = mapped_column(String(20), default="Activo")  # Activo, Inactivo
    must_change_password: Mapped[bool] = mapped_column(default=False, server_default="false")
    session_version: Mapped[int] = mapped_column(Integer, default=0, server_default="0")

    # Auditoría
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, onupdate=datetime.utcnow, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relaciones
    roles: Mapped[List[Role]] = relationship(secondary=usuario_rol, back_populates="usuarios")
    ciudad: Mapped[Optional[Ciudad]] = relationship("Ciudad", back_populates="usuarios", foreign_keys=[ciudad_id])
    area: Mapped[Optional[Area]] = relationship("Area", back_populates="usuarios")
    jefe: Mapped[Optional["Usuario"]] = relationship("Usuario", remote_side=[id])
    historiales: Mapped[List["Historial"]] = relationship("Historial", back_populates="usuario_realizo")
    importaciones: Mapped[List["Importacion"]] = relationship("Importacion", back_populates="usuario")

class Empleado(Base):
    __tablename__ = "empleados"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), index=True)
    apellido: Mapped[str] = mapped_column(String(100), index=True)
    email: Mapped[Optional[str]] = mapped_column(String(150), unique=True, index=True, nullable=True)
    cargo: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    area_id: Mapped[Optional[int]] = mapped_column(ForeignKey("areas.id", ondelete="SET NULL"), nullable=True)
    ciudad_id: Mapped[Optional[int]] = mapped_column(ForeignKey("ciudades.id", ondelete="SET NULL"), nullable=True)
    departamento: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    centro_costo: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    jefe_inmediato_id: Mapped[Optional[int]] = mapped_column(ForeignKey("empleados.id", ondelete="SET NULL"), nullable=True)
    estado: Mapped[str] = mapped_column(String(20), default="Activo")  # Activo, Inactivo

    # Auditoría
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, onupdate=datetime.utcnow, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relaciones
    ciudad: Mapped[Optional[Ciudad]] = relationship("Ciudad", back_populates="empleados", foreign_keys=[ciudad_id])
    area: Mapped[Optional[Area]] = relationship("Area", back_populates="empleados")
    jefe: Mapped[Optional["Empleado"]] = relationship("Empleado", remote_side=[id])
    lineas: Mapped[List["Linea"]] = relationship("Linea", back_populates="empleado", foreign_keys="[Linea.empleado_id]")
    equipos: Mapped[List["Equipo"]] = relationship("Equipo", back_populates="empleado")


class Operadora(Base):
    __tablename__ = "operadoras"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(50), unique=True, index=True)

    # Auditoría
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, onupdate=datetime.utcnow, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relaciones
    planes: Mapped[List["Plan"]] = relationship("Plan", back_populates="operadora")
    lineas: Mapped[List["Linea"]] = relationship("Linea", back_populates="operadora")


class Plan(Base):
    __tablename__ = "planes"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    nombre: Mapped[str] = mapped_column(String(100), index=True)
    operadora_id: Mapped[int] = mapped_column(ForeignKey("operadoras.id", ondelete="CASCADE"))
    costo: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    megas: Mapped[int] = mapped_column(Integer, default=0)
    minutos: Mapped[int] = mapped_column(Integer, default=0)
    sms: Mapped[int] = mapped_column(Integer, default=0)
    descripcion: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Auditoría
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, onupdate=datetime.utcnow, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relaciones
    operadora: Mapped[Operadora] = relationship("Operadora", back_populates="planes")
    lineas: Mapped[List["Linea"]] = relationship("Linea", back_populates="plan")


class Equipo(Base):
    __tablename__ = "equipos"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    marca: Mapped[str] = mapped_column(String(100), index=True)
    modelo: Mapped[str] = mapped_column(String(100), index=True)
    imei: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    numero_serie: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    color: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    memoria: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # ej: 128GB
    ram: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # ej: 8GB
    fecha_compra: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    proveedor: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    garantia: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    estado: Mapped[str] = mapped_column(String(50), default="Disponible")  # Disponible, Activo, En reparación, Perdido, Robado
    empleado_id: Mapped[Optional[int]] = mapped_column(ForeignKey("empleados.id", ondelete="SET NULL"), nullable=True)
    observaciones: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Auditoría
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, onupdate=datetime.utcnow, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relaciones
    empleado: Mapped[Optional[Empleado]] = relationship("Empleado", back_populates="equipos")
    lineas: Mapped[List["Linea"]] = relationship("Linea", back_populates="equipo")
    adjuntos: Mapped[List["Adjunto"]] = relationship("Adjunto", back_populates="equipo")


class Linea(Base):
    __tablename__ = "lineas"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    numero: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    iccid: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    operadora_id: Mapped[int] = mapped_column(ForeignKey("operadoras.id", ondelete="RESTRICT"))
    estado: Mapped[str] = mapped_column(String(50), default="Vigente")  # Vigente, Corte temporal, Retirado
    ciudad_id: Mapped[int] = mapped_column(ForeignKey("ciudades.id", ondelete="RESTRICT"))
    departamento: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    pais: Mapped[str] = mapped_column(String(100), default="Bolivia")
    plan_id: Mapped[int] = mapped_column(ForeignKey("planes.id", ondelete="RESTRICT"))
    costo_mensual: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    gasto_reserva: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=30.0, server_default="30.0")
    saldo_disponible: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0.0)
    credito: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0.0)
    megas_asignados: Mapped[int] = mapped_column(Integer, default=0)
    minutos: Mapped[int] = mapped_column(Integer, default=0)
    sms: Mapped[int] = mapped_column(Integer, default=0)
    empleado_id: Mapped[Optional[int]] = mapped_column(ForeignKey("empleados.id", ondelete="SET NULL"), nullable=True)
    fecha_asignacion: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    fecha_devolucion: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    fecha_alta: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    fecha_baja: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    observaciones: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Relación equipo
    equipo_id: Mapped[Optional[int]] = mapped_column(ForeignKey("equipos.id", ondelete="SET NULL"), nullable=True)
    factura: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    contrato: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    notas: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Auditoría
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, onupdate=datetime.utcnow, nullable=True)
    created_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    updated_by: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relaciones
    operadora: Mapped[Operadora] = relationship("Operadora", back_populates="lineas")
    ciudad: Mapped[Ciudad] = relationship("Ciudad", back_populates="lineas")
    plan: Mapped[Plan] = relationship("Plan", back_populates="lineas")
    empleado: Mapped[Optional[Empleado]] = relationship("Empleado", back_populates="lineas", foreign_keys=[empleado_id])
    equipo: Mapped[Optional[Equipo]] = relationship("Equipo", back_populates="lineas")
    adjuntos: Mapped[List["Adjunto"]] = relationship("Adjunto", back_populates="linea")


class Historial(Base):
    __tablename__ = "historial"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    fecha_hora: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    usuario_realizo_id: Mapped[Optional[int]] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True)
    ip: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    accion: Mapped[str] = mapped_column(String(100), index=True)  # Asignó línea, Devolvió línea, Creación, etc.
    detalle: Mapped[str] = mapped_column(Text)

    # Relación
    usuario_realizo: Mapped[Optional[Usuario]] = relationship("Usuario", back_populates="historiales")


class Adjunto(Base):
    __tablename__ = "adjuntos"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    linea_id: Mapped[Optional[int]] = mapped_column(ForeignKey("lineas.id", ondelete="CASCADE"), nullable=True)
    equipo_id: Mapped[Optional[int]] = mapped_column(ForeignKey("equipos.id", ondelete="CASCADE"), nullable=True)
    nombre_archivo: Mapped[str] = mapped_column(String(255))
    ruta_archivo: Mapped[str] = mapped_column(String(512))
    tipo_archivo: Mapped[str] = mapped_column(String(50))  # PDF, imagen
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relaciones
    linea: Mapped[Optional[Linea]] = relationship("Linea", back_populates="adjuntos")
    equipo: Mapped[Optional[Equipo]] = relationship("Equipo", back_populates="adjuntos")


class Importacion(Base):
    __tablename__ = "importaciones"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    fecha_hora: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    usuario_id: Mapped[Optional[int]] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True)
    nombre_archivo: Mapped[str] = mapped_column(String(255))
    registros_insertados: Mapped[int] = mapped_column(Integer, default=0)
    registros_actualizados: Mapped[int] = mapped_column(Integer, default=0)
    registros_omitidos: Mapped[int] = mapped_column(Integer, default=0)
    errores: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relación
    usuario: Mapped[Optional[Usuario]] = relationship("Usuario", back_populates="importaciones")
