from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload
from sqlalchemy import delete
from typing import List, Optional
import os
import uuid
import shutil

from app.database.database import get_db
from app.schemas.schemas import LineaCreate, LineaUpdate, LineaResponse, AdjuntoResponse
from app.repositories.repositories import LineaRepository, EmpleadoRepository, EquipoRepository, HistorialRepository
from app.models.models import Linea, Historial, Adjunto, Usuario, Equipo, Empleado
from app.security.dependencies import RoleChecker
from app.config.config import settings
from app.utils.uploads import save_safe_upload

router = APIRouter(prefix="/lineas", tags=["Líneas Telefónicas"])

linea_repo = LineaRepository()
empleado_repo = EmpleadoRepository()
equipo_repo = EquipoRepository()

async def _ensure_empleado_available(db: AsyncSession, empleado_id: Optional[int], current_linea_id: Optional[int] = None):
    if empleado_id is None:
        return

    stmt = select(Linea).where(Linea.empleado_id == empleado_id)
    if current_linea_id is not None:
        stmt = stmt.where(Linea.id != current_linea_id)

    res = await db.execute(stmt)
    existing = res.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=400,
            detail="El empleado ya tiene una línea asignada. Debe liberarla antes de asignar otra.",
        )

# Permisos
check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[LineaResponse])
async def list_lineas(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await linea_repo.get_all_with_relations(db)

@router.get("/{id}", response_model=LineaResponse)
async def get_linea(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    # Buscar con relaciones
    stmt = (
        select(Linea)
        .options(
            joinedload(Linea.operadora),
            joinedload(Linea.ciudad),
            joinedload(Linea.plan),
            joinedload(Linea.empleado).joinedload(Empleado.area),
            joinedload(Linea.equipo)
        )
        .where(Linea.id == id)
    )
    res = await db.execute(stmt)
    linea = res.scalar_one_or_none()
    if not linea:
        raise HTTPException(status_code=404, detail="Línea no encontrada.")
    return linea

@router.post("", response_model=LineaResponse, status_code=status.HTTP_201_CREATED)
async def create_linea(
    req: LineaCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Validar duplicado de número e iccid
    dup_num = await linea_repo.get_by_numero(db, req.numero)
    if dup_num:
        raise HTTPException(status_code=400, detail=f"El número telefónico {req.numero} ya está registrado.")
    
    dup_iccid = await linea_repo.get_by_iccid(db, req.iccid)
    if dup_iccid:
        raise HTTPException(status_code=400, detail=f"El ICCID {req.iccid} ya está registrado.")

    await _ensure_empleado_available(db, req.empleado_id)

    # Guardar en base de datos
    linea_data = req.model_dump()
    new_linea = await linea_repo.create(db, obj_in_data=linea_data, current_user_id=current_user.id)

    # Registrar historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Línea",
        detalle=f"Creó la línea {req.numero} (ICCID: {req.iccid}) con estado '{req.estado}'."
    )
    db.add(hist)
    await db.commit()
    
    # Retornar cargada
    return await get_linea(new_linea.id, db, current_user)

@router.put("/{id}", response_model=LineaResponse)
async def update_linea(
    id: int,
    req: LineaUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Buscar existente
    stmt = select(Linea).where(Linea.id == id)
    res = await db.execute(stmt)
    linea = res.scalar_one_or_none()
    if not linea:
        raise HTTPException(status_code=404, detail="Línea no encontrada.")

    # Validar duplicados si cambian
    if req.numero and req.numero != linea.numero:
        dup = await linea_repo.get_by_numero(db, req.numero)
        if dup:
            raise HTTPException(status_code=400, detail=f"El número {req.numero} ya está registrado.")
    if req.iccid and req.iccid != linea.iccid:
        dup = await linea_repo.get_by_iccid(db, req.iccid)
        if dup:
            raise HTTPException(status_code=400, detail=f"El ICCID {req.iccid} ya está registrado.")

    if req.empleado_id is not None and req.empleado_id != linea.empleado_id:
        await _ensure_empleado_available(db, req.empleado_id, current_linea_id=id)

    # Registrar cambios para el historial
    cambios = []
    
    if req.estado is not None and req.estado != linea.estado:
        cambios.append(f"Estado cambió de '{linea.estado}' a '{req.estado}'")
    
    if req.empleado_id is not None and req.empleado_id != linea.empleado_id:
        prev_emp_name = "Nadie"
        if linea.empleado_id:
            prev_emp = await db.get(Empleado, linea.empleado_id)
            prev_emp_name = f"{prev_emp.nombre} {prev_emp.apellido}" if prev_emp else "Desconocido"
            
        new_emp_name = "Nadie"
        if req.empleado_id:
            new_emp = await db.get(Empleado, req.empleado_id)
            new_emp_name = f"{new_emp.nombre} {new_emp.apellido}" if new_emp else "Desconocido"
            
        cambios.append(f"Asignación de empleado cambió de '{prev_emp_name}' a '{new_emp_name}'")
        
    if req.equipo_id is not None and req.equipo_id != linea.equipo_id:
        prev_eq_name = "Ninguno"
        if linea.equipo_id:
            prev_eq = await db.get(Equipo, linea.equipo_id)
            prev_eq_name = f"{prev_eq.marca} {prev_eq.modelo} (IMEI: {prev_eq.imei})" if prev_eq else "Desconocido"
            
        new_eq_name = "Ninguno"
        if req.equipo_id:
            new_eq = await db.get(Equipo, req.equipo_id)
            new_eq_name = f"{new_eq.marca} {new_eq.modelo} (IMEI: {new_eq.imei})" if new_eq else "Desconocido"
            
        cambios.append(f"Equipo asociado cambió de '{prev_eq_name}' a '{new_eq_name}'")

    if req.plan_id is not None and req.plan_id != linea.plan_id:
        cambios.append("Plan contratado actualizado")

    # Actualizar
    await linea_repo.update(db, db_obj=linea, obj_in_data=req, current_user_id=current_user.id)

    # Si hay cambios significativos, guardar en el historial
    if cambios:
        detalle_historial = "; ".join(cambios)
        hist = Historial(
            usuario_realizo_id=current_user.id,
            ip="127.0.0.1",
            accion="Modificación de Línea",
            detalle=f"Modificó la línea {linea.numero}. Cambios: {detalle_historial}."
        )
        db.add(hist)

    await db.commit()
    return await get_linea(linea.id, db, current_user)

@router.delete("/{id}")
async def delete_linea(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(RoleChecker(["Administrador"]))
):
    # Hard delete solo permitido para Administradores, y se registra en historial.
    linea = await db.get(Linea, id)
    if not linea:
        raise HTTPException(status_code=404, detail="Línea no encontrada.")
    
    numero = linea.numero
    await db.delete(linea)
    
    # Historial de eliminación
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Línea",
        detalle=f"Eliminó físicamente del sistema la línea telefónica {numero}."
    )
    db.add(hist)
    await db.commit()
    
    return {"message": "Línea eliminada exitosamente."}

# --- ADJUNTOS ---
@router.post("/{id}/adjuntos", response_model=AdjuntoResponse)
async def upload_adjunto(
    id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    linea = await db.get(Linea, id)
    if not linea:
        raise HTTPException(status_code=404, detail="Línea no encontrada.")

    original_name, unique_filename, tipo_archivo = await save_safe_upload(file, f"linea_{id}")

    # Registrar en base de datos
    adjunto = Adjunto(
        linea_id=id,
        nombre_archivo=original_name,
        ruta_archivo=unique_filename,
        tipo_archivo=tipo_archivo
    )
    db.add(adjunto)
    
    # Registrar en historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Adjunto Subido",
        detalle=f"Subió archivo '{original_name}' para la línea {linea.numero}."
    )
    db.add(hist)
    await db.commit()
    
    return adjunto

@router.get("/{id}/adjuntos", response_model=List[AdjuntoResponse])
async def get_adjuntos(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    stmt = select(Adjunto).where(Adjunto.linea_id == id)
    res = await db.execute(stmt)
    return list(res.scalars().all())
