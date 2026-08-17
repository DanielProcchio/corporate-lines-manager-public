from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.database.database import get_db
from app.schemas.schemas import EmpleadoCreate, EmpleadoUpdate, EmpleadoResponse
from app.repositories.repositories import EmpleadoRepository
from app.models.models import Empleado, Usuario, Historial
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/empleados", tags=["Empleados"])
empleado_repo = EmpleadoRepository()

check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[EmpleadoResponse])
async def list_empleados(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await empleado_repo.get_all_with_relations(db)

@router.post("", response_model=EmpleadoResponse, status_code=status.HTTP_201_CREATED)
async def create_empleado(
    req: EmpleadoCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Validar duplicado por email si se proporciona
    if req.email:
        existing = await empleado_repo.get_by_email(db, req.email)
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"El correo electrónico {req.email} ya está registrado en el personal."
            )

    new_empleado = await empleado_repo.create(db, obj_in_data=req.model_dump(), current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Empleado",
        detalle=f"Creó al empleado '{req.nombre} {req.apellido}' ({req.cargo or 'Sin cargo'})."
    )
    db.add(hist)
    await db.commit()
    
    # Recargar con relaciones
    all_emps = await empleado_repo.get_all_with_relations(db)
    for e in all_emps:
        if e.id == new_empleado.id:
            return e
    return new_empleado

@router.put("/{id}", response_model=EmpleadoResponse)
async def update_empleado(
    id: int,
    req: EmpleadoUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    empleado = await db.get(Empleado, id)
    if not empleado:
        raise HTTPException(status_code=404, detail="Empleado no encontrado.")

    # Validar email duplicado
    if req.email and req.email != empleado.email:
        existing = await empleado_repo.get_by_email(db, req.email)
        if existing:
            raise HTTPException(
                status_code=400,
                detail=f"El correo electrónico {req.email} ya está registrado."
            )

    await empleado_repo.update(db, db_obj=empleado, obj_in_data=req, current_user_id=current_user.id)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Modificación de Empleado",
        detalle=f"Actualizó los datos del empleado '{empleado.nombre} {empleado.apellido}'."
    )
    db.add(hist)
    await db.commit()

    # Recargar con relaciones
    all_emps = await empleado_repo.get_all_with_relations(db)
    for e in all_emps:
        if e.id == id:
            return e
    return empleado

@router.delete("/{id}")
async def delete_empleado(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(RoleChecker(["Administrador"]))
):
    empleado = await db.get(Empleado, id)
    if not empleado:
        raise HTTPException(status_code=404, detail="Empleado no encontrado.")
        
    nombre_completo = f"{empleado.nombre} {empleado.apellido}"
    await db.delete(empleado)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Empleado",
        detalle=f"Eliminó al empleado '{nombre_completo}'."
    )
    db.add(hist)
    await db.commit()
    return {"message": f"Empleado {nombre_completo} eliminado exitosamente."}
