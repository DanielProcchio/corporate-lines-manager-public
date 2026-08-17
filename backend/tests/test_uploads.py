import io

import pytest
from fastapi import HTTPException, UploadFile

from app.config.config import settings
from app.utils.uploads import save_safe_upload


@pytest.mark.asyncio
async def test_rejects_spoofed_upload(tmp_path):
    settings.UPLOAD_DIR = str(tmp_path)
    upload = UploadFile(filename="malware.pdf", file=io.BytesIO(b"not a pdf"), headers={"content-type": "application/pdf"})
    with pytest.raises(HTTPException) as error:
        await save_safe_upload(upload, "linea_1")
    assert error.value.status_code == 415


@pytest.mark.asyncio
async def test_stores_pdf_with_random_internal_name(tmp_path):
    settings.UPLOAD_DIR = str(tmp_path)
    upload = UploadFile(filename="../contrato.pdf", file=io.BytesIO(b"%PDF-1.7\ncontent"), headers={"content-type": "application/pdf"})
    original, stored, file_type = await save_safe_upload(upload, "linea_1")
    assert original == "contrato.pdf"
    assert stored.startswith("linea_1_")
    assert (tmp_path / stored).exists()
    assert file_type == "PDF"
