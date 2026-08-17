from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.config.config import settings
from app.models.models import Usuario
from app.security.dependencies import get_current_user

router = APIRouter(prefix="/uploads", tags=["Archivos"])


@router.get("/{filename}")
async def download_upload(filename: str, current_user: Usuario = Depends(get_current_user)):
    if Path(filename).name != filename:
        raise HTTPException(status_code=400, detail="Nombre de archivo inválido.")
    upload_dir = Path(settings.UPLOAD_DIR).resolve()
    path = (upload_dir / filename).resolve()
    if path.parent != upload_dir or not path.is_file():
        raise HTTPException(status_code=404, detail="Archivo no encontrado.")
    return FileResponse(path, filename=path.name, headers={"Cache-Control": "private, no-store"})
