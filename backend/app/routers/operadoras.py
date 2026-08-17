from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.database.database import get_db
from app.schemas.schemas import OperadoraCreate, OperadoraResponse
from app.repositories.repositories import OperadoraRepository
from app.models.models import Operadora, Usuario, Historial
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/operadoras", tags=["Operadoras"])
op_repo = OperadoraRepository()

check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[OperadoraResponse])
async def list_operadoras(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await op_repo.get_multi(db, limit=100)

@router.post("", response_model=OperadoraResponse, status_code=status.HTTP_201_CREATED)
async def create_operadora(
    req: OperadoraCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    dup = await op_repo.get_by_name(db, req.nombre)
    if dup:
        raise HTTPException(status_code=400, detail="Esta operadora ya está registrada.")
        
    new_op = await op_repo.create(db, obj_in_data=req.model_dump(), current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Operadora",
        detalle=f"Creó la operadora '{req.nombre}'."
    )
    db.add(hist)
    await db.commit()
    return new_op

@router.put("/{id}", response_model=OperadoraResponse)
async def update_operadora(
    id: int,
    req: OperadoraCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    op = await db.get(Operadora, id)
    if not op:
        raise HTTPException(status_code=404, detail="Operadora no encontrada.")
        
    await op_repo.update(db, db_obj=op, obj_in_data=req, current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Modificación de Operadora",
        detalle=f"Actualizó la operadora a '{op.nombre}'."
    )
    db.add(hist)
    await db.commit()
    return op

@router.delete("/{id}")
async def delete_operadora(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(RoleChecker(["Administrador"]))
):
    op = await db.get(Operadora, id)
    if not op:
        raise HTTPException(status_code=404, detail="Operadora no encontrada.")
        
    nombre = op.nombre
    await db.delete(op)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Operadora",
        detalle=f"Eliminó la operadora '{nombre}'."
    )
    db.add(hist)
    await db.commit()
    return {"message": "Operadora eliminada exitosamente."}
