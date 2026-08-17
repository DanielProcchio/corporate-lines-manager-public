from fastapi import FastAPI, HTTPException, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
import os
import time
import uuid

from app.config.config import settings
from app.database.database import Base, engine
from app.database.seed import seed_data
from app.routers import auth, dashboard, lineas, usuarios, equipos, planes, operadoras, ciudades, areas, historial, importar, backup, empleados, uploads, v2

# Configurar logs
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("CorporatePhoneManager")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Evento de inicio
    logger.info("Iniciando aplicación y verificando base de datos...")
    try:
        # Ejecutar el sembrador de base de datos para crear tablas y sembrar datos si es necesario
        await seed_data()
        logger.info("Base de datos inicializada y sembrada con éxito.")
    except Exception as e:
        logger.error(f"Error al inicializar la base de datos: {str(e)}")
    
    yield
    # Evento de apagado (opcional)
    logger.info("Apagando aplicación...")

app = FastAPI(
    title=settings.APP_NAME,
    description="API REST para la administración de líneas telefónicas corporativas, usuarios y equipos.",
    version="1.0.0",
    lifespan=lifespan
)

# Configurar CORS para permitir comunicación desde el Frontend (Vite en puerto 5173 por defecto)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def security_and_request_context(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    request.state.request_id = request_id
    started = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Frame-Options"] = "DENY"
    if settings.ENVIRONMENT == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    logger.info("request_id=%s method=%s path=%s status=%s duration_ms=%.2f", request_id, request.method, request.url.path, response.status_code, (time.perf_counter() - started) * 1000)
    return response

# Preparar el directorio; las descargas pasan por un endpoint autenticado.
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

# Registrar todos los routers de la API con el prefijo /api
app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(lineas.router, prefix="/api")
app.include_router(usuarios.router, prefix="/api")
app.include_router(empleados.router, prefix="/api")
app.include_router(equipos.router, prefix="/api")
app.include_router(planes.router, prefix="/api")
app.include_router(operadoras.router, prefix="/api")
app.include_router(ciudades.router, prefix="/api")
app.include_router(areas.router, prefix="/api")
app.include_router(historial.router, prefix="/api")
app.include_router(importar.router, prefix="/api")
app.include_router(backup.router, prefix="/api")
app.include_router(uploads.router, prefix="/api")
app.include_router(v2.router, prefix="/api")

# Manejo global de errores
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    message = str(exc.detail)
    return JSONResponse(
        status_code=exc.status_code,
        headers=exc.headers,
        content={"code": f"HTTP_{exc.status_code}", "message": message, "detail": message, "request_id": getattr(request.state, "request_id", None)},
    )

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Error no manejado en la ruta {request.url.path}: {str(exc)}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "code": "INTERNAL_ERROR",
            "message": "Ocurrió un error interno en el servidor. Por favor, intente más tarde.",
            "detail": "Ocurrió un error interno en el servidor. Por favor, intente más tarde.",
            "request_id": getattr(request.state, "request_id", None),
        }
    )

@app.get("/api/health", tags=["Salud"])
async def health_check():
    return {
        "status": "online",
        "app": settings.APP_NAME,
        "version": "1.0.0"
    }

@app.get("/api/health/live", tags=["Salud"])
async def liveness_check():
    return {"status": "alive"}

@app.get("/api/health/ready", tags=["Salud"])
async def readiness_check():
    from sqlalchemy import text
    from app.database.database import async_session
    try:
        async with async_session() as session:
            await session.execute(text("SELECT 1"))
        return {"status": "ready"}
    except Exception:
        return JSONResponse(status_code=503, content={"status": "not_ready"})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
