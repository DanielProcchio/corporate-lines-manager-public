from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select
from typing import List

from app.database.database import get_db
from app.schemas.schemas import CiudadCreate, CiudadResponse
from app.repositories.repositories import CiudadRepository
from app.models.models import Ciudad, Usuario, Empleado, Linea, Historial
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/ciudades", tags=["Ciudades"])
ciudad_repo = CiudadRepository()

check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[CiudadResponse])
async def list_ciudades(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await ciudad_repo.get_multi(db, limit=200)

@router.post("", response_model=CiudadResponse, status_code=status.HTTP_201_CREATED)
async def create_ciudad(
    req: CiudadCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Validar duplicados por nombre
    stmt = select(Ciudad).where(func.lower(Ciudad.nombre) == func.lower(req.nombre))
    res = await db.execute(stmt)
    if res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Esta ciudad ya está registrada.")
        
    new_ciudad = await ciudad_repo.create(db, obj_in_data=req.model_dump(), current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Ciudad",
        detalle=f"Creó la ciudad '{req.nombre}' ({req.departamento})."
    )
    db.add(hist)
    await db.commit()
    return new_ciudad

@router.put("/{id}", response_model=CiudadResponse)
async def update_ciudad(
    id: int,
    req: CiudadCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    ciudad = await db.get(Ciudad, id)
    if not ciudad:
        raise HTTPException(status_code=404, detail="Ciudad no encontrada.")
        
    await ciudad_repo.update(db, db_obj=ciudad, obj_in_data=req, current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Modificación de Ciudad",
        detalle=f"Actualizó la ciudad a '{ciudad.nombre}' ({ciudad.departamento})."
    )
    db.add(hist)
    await db.commit()
    return ciudad

@router.delete("/{id}")
async def delete_ciudad(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(RoleChecker(["Administrador"]))
):
    ciudad = await db.get(Ciudad, id)
    if not ciudad:
        raise HTTPException(status_code=404, detail="Ciudad no encontrada.")

    related_checks = {
        "usuarios": await db.scalar(select(func.count(Usuario.id)).where(Usuario.ciudad_id == id)),
        "empleados": await db.scalar(select(func.count(Empleado.id)).where(Empleado.ciudad_id == id)),
        "líneas": await db.scalar(select(func.count(Linea.id)).where(Linea.ciudad_id == id)),
    }
    related_names = [name for name, count in related_checks.items() if count and count > 0]
    if related_names:
        raise HTTPException(
            status_code=400,
            detail=(
                "No se puede eliminar la ciudad porque tiene registros asociados: "
                + ", ".join(related_names)
                + "."
            ),
        )

    nombre = ciudad.nombre
    await db.delete(ciudad)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Ciudad",
        detalle=f"Eliminó la ciudad '{nombre}'."
    )
    db.add(hist)
    await db.commit()
    return {"message": "Ciudad eliminada exitosamente."}
