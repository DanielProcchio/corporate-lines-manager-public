import os
import secrets
from pathlib import Path
from urllib.parse import quote_plus
from dotenv import load_dotenv

# Obtener ruta absoluta del archivo .env
BASE_DIR = Path(__file__).resolve().parent.parent.parent
dotenv_path = BASE_DIR / ".env"
load_dotenv(dotenv_path=dotenv_path)

class Settings:
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development").lower()
    DB_HOST: str = os.getenv("DB_HOST", "localhost")
    DB_PORT: str = os.getenv("DB_PORT", "5432")
    DB_NAME: str = os.getenv("DB_NAME", "corporate_phones")
    DB_USER: str = os.getenv("DB_USER", "postgres")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "postgres")
    _db_credentials = f"{quote_plus(DB_USER)}:{quote_plus(DB_PASSWORD)}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"postgresql+asyncpg://{_db_credentials}")
    DATABASE_SYNC_URL: str = os.getenv("DATABASE_SYNC_URL", f"postgresql+psycopg2://{_db_credentials}")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15"))
    REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))
    INITIAL_ADMIN_EMAIL: str = os.getenv("INITIAL_ADMIN_EMAIL", "admin@empresa.com")
    INITIAL_ADMIN_PASSWORD: str = os.getenv("INITIAL_ADMIN_PASSWORD", "")
    APP_NAME: str = os.getenv("APP_NAME", "Corporate Phone Manager")
    COMPANY_EMAIL_DOMAIN: str = os.getenv("COMPANY_EMAIL_DOMAIN", "empresa.com")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    ALLOWED_ORIGINS: list[str] = [
        value.strip() for value in os.getenv(
            "ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:8080"
        ).split(",") if value.strip()
    ]
    COOKIE_SECURE: bool = os.getenv("COOKIE_SECURE", "false").lower() == "true"
    MAX_UPLOAD_BYTES: int = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
    PASSWORD_RESET_URL: str = os.getenv("PASSWORD_RESET_URL", "")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM: str = os.getenv("SMTP_FROM", "")
    
    # Directorios del sistema
    BACKUP_DIR: str = os.getenv("BACKUP_DIR", str(BASE_DIR / "backups"))
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", str(BASE_DIR / "uploads"))

    def validate(self) -> None:
        if not self.SECRET_KEY:
            if self.ENVIRONMENT == "production":
                raise RuntimeError("SECRET_KEY es obligatoria en producción.")
            self.SECRET_KEY = secrets.token_urlsafe(48)
        if self.ENVIRONMENT == "production":
            if len(self.SECRET_KEY) < 48:
                raise RuntimeError("SECRET_KEY debe tener al menos 48 caracteres en producción.")
            if self.INITIAL_ADMIN_PASSWORD.lower() in {"admin123", "password", "changeme"} or self.INITIAL_ADMIN_PASSWORD.startswith("change-this"):
                raise RuntimeError("INITIAL_ADMIN_PASSWORD no puede usar una contraseña predeterminada.")
            if self.DB_PASSWORD in {"postgres", "password"} or self.DB_PASSWORD.startswith("change-this"):
                raise RuntimeError("DB_PASSWORD no puede usar una contraseña predeterminada.")
            if not self.COOKIE_SECURE:
                raise RuntimeError("COOKIE_SECURE debe ser true en producción.")
            if "*" in self.ALLOWED_ORIGINS:
                raise RuntimeError("ALLOWED_ORIGINS no puede contener '*' en producción.")

settings = Settings()
settings.validate()

# Asegurar directorios de carga y backups
os.makedirs(settings.BACKUP_DIR, exist_ok=True)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
