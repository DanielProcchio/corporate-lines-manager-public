import asyncio
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.config.config import settings
from app.database.database import get_db
from app.models.models import Historial, Usuario
from app.security.dependencies import RoleChecker
from app.services.backup_service import create_backup as run_backup, list_backups as read_backups

router = APIRouter(prefix="/backup", tags=["Copias de Seguridad"])
check_admin = RoleChecker(["Administrador"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_backup(db: AsyncSession = Depends(get_db), current_user: Usuario = Depends(check_admin)):
    try:
        metadata = await asyncio.to_thread(run_backup, current_user.id)
    except Exception as exc:
        raise HTTPException(status_code=500, detail="No se pudo crear y verificar la copia de seguridad.") from exc
    db.add(Historial(usuario_realizo_id=current_user.id, accion="Copia de Seguridad", detalle=f"Generó y verificó el backup cifrado '{metadata['filename']}'."))
    await db.commit()
    return metadata


@router.get("")
async def list_backups(current_user: Usuario = Depends(check_admin)):
    return await asyncio.to_thread(read_backups)


@router.get("/download/{filename}")
async def download_backup(filename: str, current_user: Usuario = Depends(check_admin)):
    if Path(filename).name != filename or not filename.endswith(".dump.enc"):
        raise HTTPException(status_code=400, detail="Nombre de archivo inválido.")
    backup_dir = Path(settings.BACKUP_DIR).resolve()
    backup_path = (backup_dir / filename).resolve()
    if backup_path.parent != backup_dir or not backup_path.is_file():
        raise HTTPException(status_code=404, detail="Archivo no encontrado.")
    return FileResponse(backup_path, media_type="application/octet-stream", filename=filename)
