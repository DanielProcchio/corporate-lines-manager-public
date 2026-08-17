from pydantic import BaseModel, EmailStr, Field
from datetime import datetime, date
from typing import List, Optional
from decimal import Decimal

# --- SEGURIDAD ---
class Token(BaseModel):
    access_token: str
    token_type: str
    rol: str
    nombre_completo: str
    must_change_password: bool = False

class TokenData(BaseModel):
    email: Optional[str] = None
    rol: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class PasswordChangeRequest(BaseModel):
    old_password: str
    new_password: str

class PasswordRecoveryRequest(BaseModel):
    email: EmailStr

class PasswordResetRequest(BaseModel):
    token: str
    new_password: str

class RefreshResponse(BaseModel):
    message: str = "Sesión renovada."


# --- ROL ---
class RoleBase(BaseModel):
    nombre: str

class RoleResponse(RoleBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- AREA ---
class AreaBase(BaseModel):
    nombre: str
    descripcion: Optional[str] = None

class AreaResponse(AreaBase):
    id: int

    class Config:
        from_attributes = True


# --- CIUDAD ---
class CiudadBase(BaseModel):
    nombre: str
    departamento: str
    pais: str = "Bolivia"

class CiudadCreate(CiudadBase):
    pass

class CiudadResponse(CiudadBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- OPERADORA ---
class OperadoraBase(BaseModel):
    nombre: str

class OperadoraCreate(OperadoraBase):
    pass

class OperadoraResponse(OperadoraBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- PLAN ---
class PlanBase(BaseModel):
    nombre: str
    operadora_id: int
    costo: Decimal
    megas: int = 0
    minutos: int = 0
    sms: int = 0
    descripcion: Optional[str] = None

class PlanCreate(PlanBase):
    pass

class PlanResponse(PlanBase):
    id: int
    operadora: Optional[OperadoraResponse] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- USUARIO ---
class UsuarioBase(BaseModel):
    nombre: str
    apellido: str
    email: EmailStr
    cargo: Optional[str] = None
    area_id: Optional[int] = None
    ciudad_id: Optional[int] = None
    departamento: Optional[str] = None
    centro_costo: Optional[str] = None
    jefe_inmediato_id: Optional[int] = None
    estado: str = "Activo"

class UsuarioCreate(UsuarioBase):
    password: str
    roles: List[str] = ["Consulta"] # Nombres de roles

class UsuarioUpdate(BaseModel):
    nombre: Optional[str] = None
    apellido: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    cargo: Optional[str] = None
    area_id: Optional[int] = None
    ciudad_id: Optional[int] = None
    departamento: Optional[str] = None
    centro_costo: Optional[str] = None
    jefe_inmediato_id: Optional[int] = None
    estado: Optional[str] = None
    roles: Optional[List[str]] = None

class UsuarioSimpleResponse(BaseModel):
    id: int
    nombre: str
    apellido: str
    email: str
    cargo: Optional[str] = None
    area: Optional[AreaResponse] = None

    class Config:
        from_attributes = True

class UsuarioResponse(UsuarioBase):
    id: int
    roles: List[RoleResponse] = []
    ciudad: Optional[CiudadResponse] = None
    area: Optional[AreaResponse] = None
    jefe: Optional[UsuarioSimpleResponse] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    must_change_password: bool = False

    class Config:
        from_attributes = True


# --- EMPLEADO ---
class EmpleadoBase(BaseModel):
    nombre: str
    apellido: str
    email: Optional[str] = None
    cargo: Optional[str] = None
    area_id: Optional[int] = None
    ciudad_id: Optional[int] = None
    departamento: Optional[str] = None
    centro_costo: Optional[str] = None
    jefe_inmediato_id: Optional[int] = None
    estado: str = "Activo"

class EmpleadoCreate(EmpleadoBase):
    pass

class EmpleadoUpdate(BaseModel):
    nombre: Optional[str] = None
    apellido: Optional[str] = None
    email: Optional[str] = None
    cargo: Optional[str] = None
    area_id: Optional[int] = None
    ciudad_id: Optional[int] = None
    departamento: Optional[str] = None
    centro_costo: Optional[str] = None
    jefe_inmediato_id: Optional[int] = None
    estado: Optional[str] = None

class EmpleadoSimpleResponse(BaseModel):
    id: int
    nombre: str
    apellido: str
    email: Optional[str] = None
    cargo: Optional[str] = None
    area: Optional[AreaResponse] = None
    centro_costo: Optional[str] = None

    class Config:
        from_attributes = True

class EmpleadoResponse(EmpleadoBase):
    id: int
    ciudad: Optional[CiudadResponse] = None
    area: Optional[AreaResponse] = None
    jefe: Optional[EmpleadoSimpleResponse] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- EQUIPO ---
class EquipoBase(BaseModel):
    marca: str
    modelo: str
    imei: str
    numero_serie: str
    color: Optional[str] = None
    memoria: Optional[str] = None
    ram: Optional[str] = None
    fecha_compra: Optional[date] = None
    proveedor: Optional[str] = None
    garantia: Optional[str] = None
    estado: str = "Disponible"
    empleado_id: Optional[int] = None
    observaciones: Optional[str] = None

class EquipoCreate(EquipoBase):
    pass

class EquipoUpdate(BaseModel):
    marca: Optional[str] = None
    modelo: Optional[str] = None
    imei: Optional[str] = None
    numero_serie: Optional[str] = None
    color: Optional[str] = None
    memoria: Optional[str] = None
    ram: Optional[str] = None
    fecha_compra: Optional[date] = None
    proveedor: Optional[str] = None
    garantia: Optional[str] = None
    estado: Optional[str] = None
    empleado_id: Optional[int] = None
    observaciones: Optional[str] = None

class EquipoSimpleResponse(BaseModel):
    id: int
    marca: str
    modelo: str
    imei: str
    numero_serie: str
    estado: str

    class Config:
        from_attributes = True

class EquipoResponse(EquipoBase):
    id: int
    empleado: Optional[EmpleadoSimpleResponse] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- LINEA ---
class LineaBase(BaseModel):
    numero: str
    iccid: str
    operadora_id: int
    estado: str = "Disponible"
    ciudad_id: int
    departamento: Optional[str] = None
    pais: str = "Bolivia"
    plan_id: int
    costo_mensual: Decimal
    gasto_reserva: Decimal = Decimal("30.0")
    saldo_disponible: Decimal = Decimal("0.0")
    credito: Decimal = Decimal("0.0")
    megas_asignados: int = 0
    minutos: int = 0
    sms: int = 0
    empleado_id: Optional[int] = None
    fecha_asignacion: Optional[date] = None
    fecha_devolucion: Optional[date] = None
    fecha_alta: Optional[date] = None
    fecha_baja: Optional[date] = None
    observaciones: Optional[str] = None
    equipo_id: Optional[int] = None
    factura: Optional[str] = None
    contrato: Optional[str] = None
    notas: Optional[str] = None

class LineaCreate(LineaBase):
    pass

class LineaUpdate(BaseModel):
    numero: Optional[str] = None
    iccid: Optional[str] = None
    operadora_id: Optional[int] = None
    estado: Optional[str] = None
    ciudad_id: Optional[int] = None
    departamento: Optional[str] = None
    pais: Optional[str] = None
    plan_id: Optional[int] = None
    costo_mensual: Optional[Decimal] = None
    gasto_reserva: Optional[Decimal] = None
    saldo_disponible: Optional[Decimal] = None
    credito: Optional[Decimal] = None
    megas_asignados: Optional[int] = None
    minutos: Optional[int] = None
    sms: Optional[int] = None
    empleado_id: Optional[int] = None
    fecha_asignacion: Optional[date] = None
    fecha_devolucion: Optional[date] = None
    fecha_alta: Optional[date] = None
    fecha_baja: Optional[date] = None
    observaciones: Optional[str] = None
    equipo_id: Optional[int] = None
    factura: Optional[str] = None
    contrato: Optional[str] = None
    notas: Optional[str] = None

class LineaResponse(LineaBase):
    id: int
    operadora: OperadoraResponse
    ciudad: CiudadResponse
    plan: PlanResponse
    empleado: Optional[EmpleadoSimpleResponse] = None
    equipo: Optional[EquipoSimpleResponse] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- HISTORIAL ---
class HistorialResponse(BaseModel):
    id: int
    fecha_hora: datetime
    usuario_realizo_id: Optional[int] = None
    usuario_realizo: Optional[UsuarioSimpleResponse] = None
    ip: Optional[str] = None
    accion: str
    detalle: str

    class Config:
        from_attributes = True


# --- ADJUNTO ---
class AdjuntoResponse(BaseModel):
    id: int
    linea_id: Optional[int] = None
    equipo_id: Optional[int] = None
    nombre_archivo: str
    ruta_archivo: str
    tipo_archivo: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- IMPORTACION ---
class ImportacionResponse(BaseModel):
    id: int
    fecha_hora: datetime
    usuario_id: Optional[int] = None
    usuario: Optional[UsuarioSimpleResponse] = None
    nombre_archivo: str
    registros_insertados: int
    registros_actualizados: int
    registros_omitidos: int
    errores: Optional[str] = None

    class Config:
        from_attributes = True


# --- DASHBOARD Y REPORTES ---
class DashboardSummary(BaseModel):
    total_lineas: int
    lineas_vigentes: int
    lineas_corte_temporal: int
    lineas_retiradas: int
    total_equipos: int
    equipos_disponibles: int
    equipos_asignados: int
    costo_mensual_total: Decimal
    consumo_por_ciudad: List[dict]
    consumo_por_area: List[dict]
