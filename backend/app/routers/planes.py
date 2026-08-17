from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.database.database import get_db
from app.schemas.schemas import PlanCreate, PlanResponse
from app.repositories.repositories import PlanRepository
from app.models.models import Plan, Usuario, Historial
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/planes", tags=["Planes de Telefonía"])
plan_repo = PlanRepository()

check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[PlanResponse])
async def list_planes(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await plan_repo.get_all_with_relations(db)

@router.post("", response_model=PlanResponse, status_code=status.HTTP_201_CREATED)
async def create_plan(
    req: PlanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Validar duplicados por nombre y operadora
    dup = await plan_repo.get_by_name_and_op(db, req.nombre, req.operadora_id)
    if dup:
        raise HTTPException(status_code=400, detail="Este plan ya está registrado para esta operadora.")

    new_plan = await plan_repo.create(db, obj_in_data=req.model_dump(), current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Plan",
        detalle=f"Creó el plan '{req.nombre}' con costo {req.costo}."
    )
    db.add(hist)
    await db.commit()
    
    # Recargar con relaciones
    all_p = await plan_repo.get_all_with_relations(db)
    for p in all_p:
        if p.id == new_plan.id:
            return p
    return new_plan

@router.put("/{id}", response_model=PlanResponse)
async def update_plan(
    id: int,
    req: PlanCreate, # Para planes simplificamos y usamos el mismo esquema para crear/actualizar
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    plan = await db.get(Plan, id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan no encontrado.")
        
    await plan_repo.update(db, db_obj=plan, obj_in_data=req, current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Modificación de Plan",
        detalle=f"Actualizó el plan '{plan.nombre}'."
    )
    db.add(hist)
    await db.commit()
    
    # Recargar
    all_p = await plan_repo.get_all_with_relations(db)
    for p in all_p:
        if p.id == id:
            return p
    return plan

@router.delete("/{id}")
async def delete_plan(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(RoleChecker(["Administrador"]))
):
    plan = await db.get(Plan, id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan no encontrado.")
        
    nombre = plan.nombre
    await db.delete(plan)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Plan",
        detalle=f"Eliminó el plan '{nombre}'."
    )
    db.add(hist)
    await db.commit()
    return {"message": "Plan eliminado exitosamente."}
