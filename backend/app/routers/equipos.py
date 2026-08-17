from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload
from typing import List, Optional
import os
import uuid
import shutil

from app.database.database import get_db
from app.schemas.schemas import EquipoCreate, EquipoUpdate, EquipoResponse, AdjuntoResponse
from app.repositories.repositories import EquipoRepository
from app.models.models import Equipo, Historial, Adjunto, Usuario, Empleado
from app.security.dependencies import RoleChecker
from app.config.config import settings
from app.utils.uploads import save_safe_upload

router = APIRouter(prefix="/equipos", tags=["Equipos Celulares"])
equipo_repo = EquipoRepository()

check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[EquipoResponse])
async def list_equipos(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await equipo_repo.get_all_with_relations(db)

@router.get("/{id}", response_model=EquipoResponse)
async def get_equipo(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    stmt = select(Equipo).options(joinedload(Equipo.empleado).joinedload(Empleado.area)).where(Equipo.id == id)
    res = await db.execute(stmt)
    equipo = res.scalar_one_or_none()
    if not equipo:
        raise HTTPException(status_code=404, detail="Equipo no encontrado.")
    return equipo

@router.post("", response_model=EquipoResponse, status_code=status.HTTP_201_CREATED)
async def create_equipo(
    req: EquipoCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Validar duplicados de IMEI y Serie
    dup_imei = await equipo_repo.get_by_imei(db, req.imei)
    if dup_imei:
        raise HTTPException(status_code=400, detail=f"El IMEI {req.imei} ya está registrado.")
        
    dup_serie = await equipo_repo.get_by_serie(db, req.numero_serie)
    if dup_serie:
        raise HTTPException(status_code=400, detail=f"El número de serie {req.numero_serie} ya está registrado.")

    new_eq = await equipo_repo.create(db, obj_in_data=req.model_dump(), current_user_id=current_user.id)

    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Equipo",
        detalle=f"Creó el equipo {req.marca} {req.modelo} (IMEI: {req.imei}, Serie: {req.numero_serie}) con estado '{req.estado}'."
    )
    db.add(hist)
    await db.commit()
    
    return await get_equipo(new_eq.id, db, current_user)

@router.put("/{id}", response_model=EquipoResponse)
async def update_equipo(
    id: int,
    req: EquipoUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    stmt = select(Equipo).where(Equipo.id == id)
    res = await db.execute(stmt)
    eq = res.scalar_one_or_none()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipo no encontrado.")

    # Validar IMEI y Serie duplicados si cambian
    if req.imei and req.imei != eq.imei:
        dup = await equipo_repo.get_by_imei(db, req.imei)
        if dup:
            raise HTTPException(status_code=400, detail=f"El IMEI {req.imei} ya está registrado.")
    if req.numero_serie and req.numero_serie != eq.numero_serie:
        dup = await equipo_repo.get_by_serie(db, req.numero_serie)
        if dup:
            raise HTTPException(status_code=400, detail=f"El número de serie {req.numero_serie} ya está registrado.")

    # Trackear cambios
    cambios = []
    if req.estado and req.estado != eq.estado:
        cambios.append(f"Estado cambió de '{eq.estado}' a '{req.estado}'")
    if req.empleado_id is not None and req.empleado_id != eq.empleado_id:
        prev_emp_name = "Nadie"
        if eq.empleado_id:
            prev_emp = await db.get(Empleado, eq.empleado_id)
            prev_emp_name = f"{prev_emp.nombre} {prev_emp.apellido}" if prev_emp else "Desconocido"
        new_emp_name = "Nadie"
        if req.empleado_id:
            new_emp = await db.get(Empleado, req.empleado_id)
            new_emp_name = f"{new_emp.nombre} {new_emp.apellido}" if new_emp else "Desconocido"
        cambios.append(f"Asignación de empleado de '{prev_emp_name}' a '{new_emp_name}'")

    # Actualizar
    await equipo_repo.update(db, db_obj=eq, obj_in_data=req, current_user_id=current_user.id)

    if cambios:
        detalle = "; ".join(cambios)
        hist = Historial(
            usuario_realizo_id=current_user.id,
            ip="127.0.0.1",
            accion="Modificación de Equipo",
            detalle=f"Modificó el equipo {eq.marca} {eq.modelo} (IMEI: {eq.imei}). Cambios: {detalle}."
        )
        db.add(hist)

    await db.commit()
    return await get_equipo(eq.id, db, current_user)

@router.delete("/{id}")
async def delete_equipo(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(RoleChecker(["Administrador"]))
):
    eq = await db.get(Equipo, id)
    if not eq:
        raise HTTPException(status_code=404, detail="Equipo no encontrado.")

    marca = eq.marca
    modelo = eq.modelo
    imei = eq.imei
    
    await db.delete(eq)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Equipo",
        detalle=f"Eliminó físicamente del sistema el equipo {marca} {modelo} (IMEI: {imei})."
    )
    db.add(hist)
    await db.commit()
    
    return {"message": "Equipo eliminado exitosamente."}

# --- ADJUNTOS ---
@router.post("/{id}/adjuntos", response_model=AdjuntoResponse)
async def upload_adjunto_equipo(
    id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    eq = await db.get(Equipo, id)
    if not eq:
        raise HTTPException(status_code=404, detail="Equipo no encontrado.")

    original_name, unique_filename, tipo_archivo = await save_safe_upload(file, f"equipo_{id}")

    # Registrar en base de datos
    adjunto = Adjunto(
        equipo_id=id,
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
        detalle=f"Subió archivo '{original_name}' para el equipo {eq.marca} {eq.modelo} (IMEI: {eq.imei})."
    )
    db.add(hist)
    await db.commit()
    
    return adjunto

@router.get("/{id}/adjuntos", response_model=List[AdjuntoResponse])
async def get_adjuntos_equipo(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    stmt = select(Adjunto).where(Adjunto.equipo_id == id)
    res = await db.execute(stmt)
    return list(res.scalars().all())
