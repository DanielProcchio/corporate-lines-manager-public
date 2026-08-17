from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.database.database import get_db
from app.schemas.schemas import HistorialResponse
from app.repositories.repositories import HistorialRepository
from app.models.models import Usuario
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/historial", tags=["Historial de Auditoría"])
historial_repo = HistorialRepository()

check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=List[HistorialResponse])
async def list_historial(
    skip: int = 0,
    limit: int = 500,
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    return await historial_repo.get_all_with_relations(db, skip=skip, limit=limit)
