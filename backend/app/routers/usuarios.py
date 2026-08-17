from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete, insert
from typing import List

from app.database.database import get_db
from app.schemas.schemas import UsuarioCreate, UsuarioUpdate, UsuarioResponse
from app.repositories.repositories import UsuarioRepository, RoleRepository
from app.models.models import Usuario, Role, Historial, usuario_rol
from app.security.security import get_password_hash, is_password_strong
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/usuarios", tags=["Usuarios"])

usuario_repo = UsuarioRepository()
role_repo = RoleRepository()

check_admin = RoleChecker(["Administrador"])
check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[UsuarioResponse])
async def list_usuarios(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await usuario_repo.get_all_with_relations(db)

@router.get("/{id}", response_model=UsuarioResponse)
async def get_usuario(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    user = await db.get(Usuario, id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado.")
    
    # Cargar relaciones completas
    stmt = (
        select(Usuario)
        .options(
            select(Usuario).options
        )
    )
    # Volver a cargar con repositorio de relaciones
    all_users = await usuario_repo.get_all_with_relations(db)
    for u in all_users:
        if u.id == id:
            return u
            
    raise HTTPException(status_code=404, detail="Usuario no encontrado.")

@router.post("", response_model=UsuarioResponse, status_code=status.HTTP_201_CREATED)
async def create_usuario(
    req: UsuarioCreate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Validar duplicado por email
    existing_user = await usuario_repo.get_by_email(db, req.email)
    if existing_user:
        raise HTTPException(
            status_code=400,
            detail=f"El correo electrónico {req.email} ya está registrado."
        )

    # Preparar datos de creación
    if not is_password_strong(req.password):
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 10 caracteres, mayúscula, minúscula y número.")
    obj_data = req.model_dump(exclude={"roles", "password"})
    obj_data["hashed_password"] = get_password_hash(req.password)
    
    # Crear usuario
    new_user = await usuario_repo.create(db, obj_in_data=obj_data, current_user_id=current_user.id)
    
    # Asignar roles
    role_ids = []
    for r_name in req.roles:
        role = await role_repo.get_by_name(db, r_name)
        if role:
            role_ids.append(role.id)

    if role_ids:
        await db.execute(insert(usuario_rol).values([
            {"usuario_id": new_user.id, "rol_id": role_id}
            for role_id in role_ids
        ]))
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Creación de Usuario",
        detalle=f"Creó al usuario {req.nombre} {req.apellido} ({req.email}) con roles {req.roles}."
    )
    db.add(hist)
    
    await db.commit()
    
    # Recargar con relaciones
    all_users = await usuario_repo.get_all_with_relations(db)
    for u in all_users:
        if u.id == new_user.id:
            return u
            
    return new_user

@router.put("/{id}", response_model=UsuarioResponse)
async def update_usuario(
    id: int,
    req: UsuarioUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    # Buscar existente
    stmt = select(Usuario).where(Usuario.id == id)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado.")

    # Validar email duplicado
    if req.email and req.email != user.email:
        existing_user = await usuario_repo.get_by_email(db, req.email)
        if existing_user:
            raise HTTPException(status_code=400, detail=f"El correo {req.email} ya está registrado.")

    # Preparar datos de actualización
    update_data = req.model_dump(exclude_unset=True, exclude={"roles", "password"})
    if req.password:
        if not is_password_strong(req.password):
            raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 10 caracteres, mayúscula, minúscula y número.")
        update_data["hashed_password"] = get_password_hash(req.password)
        update_data["session_version"] = user.session_version + 1

    # Actualizar roles si vienen
    if req.roles is not None:
        # Limpiar anteriores
        user.roles.clear()
        for r_name in req.roles:
            role = await role_repo.get_by_name(db, r_name)
            if role:
                user.roles.append(role)

    # Actualizar usuario
    await usuario_repo.update(db, db_obj=user, obj_in_data=update_data, current_user_id=current_user.id)

    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Modificación de Usuario",
        detalle=f"Actualizó datos del usuario {user.nombre} {user.apellido} ({user.email})."
    )
    db.add(hist)
    
    await db.commit()
    
    # Recargar con relaciones
    all_users = await usuario_repo.get_all_with_relations(db)
    for u in all_users:
        if u.id == id:
            return u
            
    return user

@router.delete("/{id}")
async def delete_usuario(
    id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin)
):
    user = await db.get(Usuario, id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado.")
    
    # Evitar auto-eliminación
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="No puede eliminarse a sí mismo.")

    nombre_completo = f"{user.nombre} {user.apellido}"
    
    # Hard delete (remueve el registro de usuarios)
    await db.delete(user)
    
    # Historial
    hist = Historial(
        usuario_realizo_id=current_user.id,
        ip="127.0.0.1",
        accion="Eliminación de Usuario",
        detalle=f"Eliminó al usuario {nombre_completo} ({user.email})."
    )
    db.add(hist)
    
    await db.commit()
    return {"message": "Usuario eliminado exitosamente de la base de datos."}
