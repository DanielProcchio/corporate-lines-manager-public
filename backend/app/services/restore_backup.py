import argparse
import os
import subprocess
import tempfile
from pathlib import Path

from app.services.backup_service import _database_environment, _decrypt_file, verify_backup


def main() -> None:
    parser = argparse.ArgumentParser(description="Verifica y restaura un backup cifrado en una base PostgreSQL explícita.")
    parser.add_argument("backup", type=Path)
    parser.add_argument("--target-database", required=True)
    parser.add_argument("--allow-production", action="store_true")
    args = parser.parse_args()
    configured_database = os.getenv("DB_NAME", "corporate_phones")
    if args.target_database == configured_database and not args.allow_production:
        parser.error("Se requiere --allow-production para restaurar sobre la base configurada.")
    verify_backup(args.backup)
    with tempfile.NamedTemporaryFile(suffix=".dump", delete=False) as tmp:
        decrypted = Path(tmp.name)
    try:
        _decrypt_file(args.backup, decrypted)
        command = [
            "pg_restore", "--clean", "--if-exists", "--no-owner", "--exit-on-error",
            "-h", os.getenv("DB_HOST", "db"), "-p", os.getenv("DB_PORT", "5432"),
            "-U", os.getenv("DB_USER", "postgres"), "-d", args.target_database, str(decrypted),
        ]
        subprocess.run(command, env=_database_environment(), check=True)
    finally:
        decrypted.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
