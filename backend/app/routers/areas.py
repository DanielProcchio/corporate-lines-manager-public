from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.database.database import get_db
from app.schemas.schemas import AreaBase, AreaResponse
from app.repositories.repositories import AreaRepository
from app.models.models import Area, Usuario, Historial
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/areas", tags=["Áreas"])
area_repo = AreaRepository()

check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[AreaResponse])
async def list_areas(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await area_repo.get_multi(db, limit=100)

@router.post("", response_model=AreaResponse, status_code=status.HTTP_201_CREATED)
async def create_area(
    req: AreaBase,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    dup = await area_repo.get_by_name(db, req.nombre)
    if dup:
        raise HTTPException(status_code=400, detail="Esta área ya está registrada.")
        
    new_area = await area_repo.create(db, obj_in_data=req.model_dump(), current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Área",
        detalle=f"Creó el área '{req.nombre}'."
    )
    db.add(hist)
    await db.commit()
    return new_area

@router.put("/{id}", response_model=AreaResponse)
async def update_area(
    id: int,
    req: AreaBase,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    area = await db.get(Area, id)
    if not area:
        raise HTTPException(status_code=404, detail="Área no encontrada.")
        
    await area_repo.update(db, db_obj=area, obj_in_data=req, current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Modificación de Área",
        detalle=f"Actualizó el área a '{area.nombre}'."
    )
    db.add(hist)
    await db.commit()
    return area

@router.delete("/{id}")
async def delete_area(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(RoleChecker(["Administrador"]))
):
    area = await db.get(Area, id)
    if not area:
        raise HTTPException(status_code=404, detail="Área no encontrada.")
        
    nombre = area.nombre
    await db.delete(area)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Área",
        detalle=f"Eliminó el área '{nombre}'."
    )
    db.add(hist)
    await db.commit()
    return {"message": "Área eliminada exitosamente."}
