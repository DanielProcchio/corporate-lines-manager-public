from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any
import io
import json

from app.database.database import get_db
from app.services.import_service import ImportService
from app.models.models import Usuario, Importacion
from app.schemas.schemas import ImportacionResponse
from app.repositories.repositories import ImportacionRepository
from app.security.dependencies import RoleChecker
from app.config.config import settings

router = APIRouter(prefix="/importar", tags=["Importación Masiva"])
import_service = ImportService()
importacion_repo = ImportacionRepository()

check_admin_or_supervisor = RoleChecker(["Administrador", "Supervisor"])

@router.post("")
async def upload_excel(
    file: UploadFile = File(...),
    crear_entidades: bool = Form(False),
    actualizar_existentes: bool = Form(True),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    if not (file.filename or "").lower().endswith(".xlsx") or file.content_type not in {
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/octet-stream",
    }:
        raise HTTPException(status_code=415, detail="El archivo debe ser Excel (.xlsx).")

    file_content = await file.read(settings.MAX_UPLOAD_BYTES + 1)
    await file.close()
    if len(file_content) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="El archivo excede el tamaño máximo permitido.")
    if not file_content.startswith(b"PK"):
        raise HTTPException(status_code=415, detail="El contenido no corresponde a un archivo XLSX válido.")
    
    result = await import_service.process_excel(
        db=db,
        file_content=file_content,
        filename=file.filename,
        current_user_id=current_user.id,
        crear_entidades=crear_entidades,
        actualizar_existentes=actualizar_existentes
    )
    
    return result

@router.post("/descargar-errores")
async def descargar_errores(
    payload: List[Dict[str, Any]],
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    try:
        excel_bin = import_service.generate_error_excel(payload)
        return StreamingResponse(
            io.BytesIO(excel_bin),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=reporte_errores_importacion.xlsx"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al generar Excel: {str(e)}")

@router.get("/historial", response_model=List[ImportacionResponse])
async def list_importaciones(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_admin_or_supervisor)
):
    return await importacion_repo.get_all_with_relations(db)
