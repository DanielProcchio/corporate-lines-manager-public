import base64
import hashlib
import json
import os
import subprocess
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

from app.config.config import settings


def _encryption_key() -> bytes:
    raw = os.getenv("BACKUP_ENCRYPTION_KEY", "")
    try:
        key = base64.urlsafe_b64decode(raw.encode())
    except Exception as exc:
        raise RuntimeError("BACKUP_ENCRYPTION_KEY debe estar codificada en base64 URL-safe.") from exc
    if len(key) != 32:
        raise RuntimeError("BACKUP_ENCRYPTION_KEY debe representar exactamente 32 bytes.")
    return key


def _database_environment() -> dict[str, str]:
    env = os.environ.copy()
    env["PGPASSWORD"] = os.getenv("DB_PASSWORD", "")
    return env


def _database_args() -> list[str]:
    return [
        "-h", os.getenv("DB_HOST", "db"),
        "-p", os.getenv("DB_PORT", "5432"),
        "-U", os.getenv("DB_USER", "postgres"),
        "-d", os.getenv("DB_NAME", "corporate_phones"),
    ]


def _encrypt_file(source: Path, destination: Path) -> None:
    nonce = os.urandom(12)
    encryptor = Cipher(algorithms.AES(_encryption_key()), modes.GCM(nonce)).encryptor()
    with source.open("rb") as src, destination.open("wb") as dst:
        dst.write(b"CLMBACKUP1" + nonce)
        while chunk := src.read(1024 * 1024):
            dst.write(encryptor.update(chunk))
        dst.write(encryptor.finalize())
        dst.write(encryptor.tag)


def _decrypt_file(source: Path, destination: Path) -> None:
    size = source.stat().st_size
    with source.open("rb") as src:
        if src.read(10) != b"CLMBACKUP1":
            raise RuntimeError("Formato de backup cifrado inválido.")
        nonce = src.read(12)
        src.seek(size - 16)
        tag = src.read(16)
        src.seek(22)
        remaining = size - 22 - 16
        decryptor = Cipher(algorithms.AES(_encryption_key()), modes.GCM(nonce, tag)).decryptor()
        with destination.open("wb") as dst:
            while remaining:
                chunk = src.read(min(1024 * 1024, remaining))
                remaining -= len(chunk)
                dst.write(decryptor.update(chunk))
            dst.write(decryptor.finalize())


def verify_backup(path: Path) -> None:
    with tempfile.NamedTemporaryFile(suffix=".dump", delete=False) as tmp:
        temporary_path = Path(tmp.name)
    try:
        _decrypt_file(path, temporary_path)
        subprocess.run(["pg_restore", "--list", str(temporary_path)], capture_output=True, text=True, check=True)
    finally:
        temporary_path.unlink(missing_ok=True)


def create_backup(created_by: int | None = None) -> dict:
    backup_dir = Path(settings.BACKUP_DIR).resolve()
    backup_dir.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    encrypted_path = backup_dir / f"backup_{timestamp}.dump.enc"
    with tempfile.NamedTemporaryFile(suffix=".dump", delete=False) as tmp:
        temporary_path = Path(tmp.name)
    try:
        subprocess.run(
            ["pg_dump", *_database_args(), "--format=custom", "--no-password", "--file", str(temporary_path)],
            env=_database_environment(), capture_output=True, text=True, check=True,
        )
        _encrypt_file(temporary_path, encrypted_path)
        verify_backup(encrypted_path)
        checksum = hashlib.sha256(encrypted_path.read_bytes()).hexdigest()
        metadata = {
            "filename": encrypted_path.name,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "created_by": created_by,
            "size_bytes": encrypted_path.stat().st_size,
            "sha256": checksum,
            "verified": True,
        }
        encrypted_path.with_suffix(encrypted_path.suffix + ".json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
        prune_backups(30)
        return metadata
    except Exception:
        encrypted_path.unlink(missing_ok=True)
        raise
    finally:
        temporary_path.unlink(missing_ok=True)


def prune_backups(retention_days: int) -> None:
    cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
    for path in Path(settings.BACKUP_DIR).glob("backup_*.dump.enc"):
        modified = datetime.fromtimestamp(path.stat().st_mtime, timezone.utc)
        if modified < cutoff:
            path.unlink(missing_ok=True)
            path.with_suffix(path.suffix + ".json").unlink(missing_ok=True)


def list_backups() -> list[dict]:
    result = []
    for path in Path(settings.BACKUP_DIR).glob("backup_*.dump.enc"):
        metadata_path = path.with_suffix(path.suffix + ".json")
        if metadata_path.exists():
            metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
        else:
            metadata = {"filename": path.name, "created_at": datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat(), "size_bytes": path.stat().st_size, "verified": False}
        result.append(metadata)
    return sorted(result, key=lambda item: item["created_at"], reverse=True)
