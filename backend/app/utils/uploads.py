from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile

from app.config.config import settings

ALLOWED_TYPES = {
    ".pdf": ("application/pdf", b"%PDF"),
    ".jpg": ("image/jpeg", b"\xff\xd8\xff"),
    ".jpeg": ("image/jpeg", b"\xff\xd8\xff"),
    ".png": ("image/png", b"\x89PNG\r\n\x1a\n"),
    ".webp": ("image/webp", b"RIFF"),
}


async def save_safe_upload(file: UploadFile, prefix: str) -> tuple[str, str, str]:
    original_name = Path(file.filename or "archivo").name
    extension = Path(original_name).suffix.lower()
    expected = ALLOWED_TYPES.get(extension)
    if not expected or file.content_type != expected[0]:
        raise HTTPException(status_code=415, detail="Solo se permiten archivos PDF, JPG, PNG o WEBP.")
    first_chunk = await file.read(8192)
    if not first_chunk.startswith(expected[1]) or (extension == ".webp" and first_chunk[8:12] != b"WEBP"):
        raise HTTPException(status_code=415, detail="El contenido del archivo no coincide con su tipo.")
    upload_dir = Path(settings.UPLOAD_DIR).resolve()
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{prefix}_{uuid4().hex}{extension}"
    destination = upload_dir / stored_name
    size = 0
    try:
        with destination.open("wb") as output:
            chunk = first_chunk
            while chunk:
                size += len(chunk)
                if size > settings.MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="El archivo excede el tamaño máximo permitido.")
                output.write(chunk)
                chunk = await file.read(1024 * 1024)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    finally:
        await file.close()
    return original_name, stored_name, "PDF" if extension == ".pdf" else "Imagen"
