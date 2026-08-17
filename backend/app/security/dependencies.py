from fastapi import Cookie, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.database.database import get_db
from app.security.security import decode_token
from app.repositories.repositories import UsuarioRepository
from app.models.models import Usuario

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)
usuario_repo = UsuarioRepository()

async def get_current_user(
    db: AsyncSession = Depends(get_db),
    token: str = Depends(oauth2_scheme),
    access_token: str = Cookie(None)
) -> Usuario:
    actual_token = token or access_token
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar el token de autenticación.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if actual_token is None:
        raise credentials_exception
        
    payload = decode_token(actual_token)
    if payload is None:
        raise credentials_exception
    if payload.get("type", "access") != "access":
        raise credentials_exception
    
    email: str = payload.get("sub")
    if email is None:
        raise credentials_exception
        
    user = await usuario_repo.get_by_email(db, email)
    if user is None:
        raise credentials_exception
    if payload.get("sv", 0) != user.session_version:
        raise credentials_exception
    
    if user.estado != "Activo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Este usuario se encuentra inactivo."
        )
        
    return user

class RoleChecker:
    def __init__(self, allowed_roles: List[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user: Usuario = Depends(get_current_user)):
        user_role_names = [role.nombre for role in current_user.roles]
        
        # El Administrador tiene acceso a todo de forma predeterminada
        if "Administrador" in user_role_names:
            return current_user
            
        # Comprobar si el rol del usuario está permitido
        has_access = any(role in self.allowed_roles for role in user_role_names)
        if not has_access:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tiene permisos suficientes para realizar esta acción."
            )
        return current_user
