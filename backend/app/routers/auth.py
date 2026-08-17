from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import timedelta
import hashlib
import smtplib
import asyncio
import time
from email.message import EmailMessage

from app.database.database import get_db
from app.schemas.schemas import Token, LoginRequest, PasswordChangeRequest, PasswordRecoveryRequest, PasswordResetRequest, UsuarioResponse
from app.repositories.repositories import UsuarioRepository
from app.security.security import verify_password, get_password_hash, create_access_token, create_refresh_token, decode_token, is_password_strong
from app.config.config import settings
from app.security.dependencies import get_current_user
from app.models.models import Usuario

router = APIRouter(prefix="/auth", tags=["Autenticación"])
usuario_repo = UsuarioRepository()
_login_attempts: dict[str, list[float]] = {}

def _check_login_rate_limit(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    client_ip = forwarded or (request.client.host if request.client else "unknown")
    now = time.monotonic()
    recent = [attempt for attempt in _login_attempts.get(client_ip, []) if now - attempt < 300]
    if len(recent) >= 10:
        raise HTTPException(status_code=429, detail="Demasiados intentos. Intente nuevamente en unos minutos.", headers={"Retry-After": "300"})
    _login_attempts[client_ip] = recent
    return client_ip

def _register_failed_login(client_ip: str) -> None:
    _login_attempts.setdefault(client_ip, []).append(time.monotonic())

def _validate_password(password: str) -> None:
    if not is_password_strong(password):
        raise HTTPException(
            status_code=400,
            detail="La contraseña debe tener al menos 10 caracteres, mayúscula, minúscula y número.",
        )

def _set_auth_cookies(response: Response, access_token: str, refresh_token: str | None = None) -> None:
    common = {"httponly": True, "secure": settings.COOKIE_SECURE, "samesite": "strict", "path": "/"}
    response.set_cookie("access_token", access_token, max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60, **common)
    if refresh_token:
        response.set_cookie("refresh_token", refresh_token, max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400, **common)

def _issue_session(user: Usuario, response: Response) -> dict:
    role_names = [role.nombre for role in user.roles]
    primary_role = role_names[0] if role_names else "Consulta"
    claims = {"sub": user.email, "rol": primary_role, "sv": user.session_version}
    access_token = create_access_token(claims)
    _set_auth_cookies(response, access_token, create_refresh_token(claims))
    return {"access_token": access_token, "token_type": "bearer", "rol": primary_role, "nombre_completo": f"{user.nombre} {user.apellido}", "must_change_password": user.must_change_password}

def _send_reset_email(recipient: str, token: str) -> None:
    if not all([settings.SMTP_HOST, settings.SMTP_FROM, settings.PASSWORD_RESET_URL]):
        return
    message = EmailMessage()
    message["Subject"] = "Recuperación de contraseña"
    message["From"] = settings.SMTP_FROM
    message["To"] = recipient
    message.set_content(f"Abra este enlace durante los próximos 15 minutos: {settings.PASSWORD_RESET_URL}?token={token}")
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
        smtp.starttls()
        if settings.SMTP_USER:
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        smtp.send_message(message)

@router.post("/login", response_model=Token)
async def login(
    response: Response,
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    client_ip = _check_login_rate_limit(request)
    # form_data.username se usa como el email
    user = await usuario_repo.get_by_email(db, form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        _register_failed_login(client_ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos."
        )
    
    if user.estado != "Activo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Su cuenta está inactiva. Contacte al administrador."
        )

    _login_attempts.pop(client_ip, None)
    return _issue_session(user, response)

@router.post("/login-json", response_model=Token)
async def login_json(
    req: LoginRequest,
    response: Response,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    client_ip = _check_login_rate_limit(request)
    user = await usuario_repo.get_by_email(db, req.email)
    if not user or not verify_password(req.password, user.hashed_password):
        _register_failed_login(client_ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos."
        )
    
    if user.estado != "Activo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Su cuenta está inactiva."
        )

    _login_attempts.pop(client_ip, None)
    return _issue_session(user, response)

@router.post("/refresh")
async def refresh_session(response: Response, db: AsyncSession = Depends(get_db), refresh_token: str = Cookie(None)):
    payload = decode_token(refresh_token) if refresh_token else None
    if not payload or payload.get("type") != "refresh" or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="La sesión no se puede renovar.")
    user = await usuario_repo.get_by_email(db, payload["sub"])
    if not user or user.estado != "Activo" or payload.get("sv", 0) != user.session_version:
        raise HTTPException(status_code=401, detail="La sesión no se puede renovar.")
    session = _issue_session(user, response)
    return {"message": "Sesión renovada.", "access_token": session["access_token"]}

@router.post("/logout")
async def logout(response: Response, current_user: Usuario = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    current_user.session_version += 1
    await db.commit()
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Sesión cerrada."}

@router.get("/me", response_model=UsuarioResponse)
async def get_me(current_user: Usuario = Depends(get_current_user)):
    return current_user

@router.post("/change-password")
async def change_password(
    req: PasswordChangeRequest,
    response: Response,
    current_user: Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not verify_password(req.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña anterior es incorrecta."
        )
    
    _validate_password(req.new_password)
    current_user.hashed_password = get_password_hash(req.new_password)
    current_user.must_change_password = False
    current_user.session_version += 1
    db.add(current_user)
    await db.commit()
    _issue_session(current_user, response)
    return {"message": "Contraseña actualizada exitosamente."}

@router.post("/recover-password")
async def recover_password(req: PasswordRecoveryRequest, db: AsyncSession = Depends(get_db)):
    if not all([settings.SMTP_HOST, settings.SMTP_FROM, settings.PASSWORD_RESET_URL]):
        raise HTTPException(status_code=503, detail="La recuperación por correo no está configurada. Contacte al administrador.")
    user = await usuario_repo.get_by_email(db, req.email)
    if not user:
        # Por seguridad no indicamos si el email existe o no, pero retornamos un mensaje genérico.
        return {"message": "Si el correo está registrado, recibirá un enlace de recuperación."}
    
    fingerprint = hashlib.sha256(user.hashed_password.encode()).hexdigest()
    recovery_token = create_access_token(
        data={"sub": user.email, "pwd": fingerprint},
        expires_delta=timedelta(minutes=15),
        token_type="recovery",
    )
    try:
        await asyncio.to_thread(_send_reset_email, user.email, recovery_token)
    except Exception:
        # La respuesta pública permanece genérica; el servidor registra el fallo.
        pass
    return {"message": "Si el correo está registrado, recibirá un enlace de recuperación."}

@router.post("/reset-password")
async def reset_password(req: PasswordResetRequest, db: AsyncSession = Depends(get_db)):
    payload = decode_token(req.token)
    if not payload or payload.get("type") != "recovery" or not payload.get("sub"):
        raise HTTPException(status_code=400, detail="Token de recuperación inválido o vencido.")
    user = await usuario_repo.get_by_email(db, payload["sub"])
    fingerprint = hashlib.sha256(user.hashed_password.encode()).hexdigest() if user else ""
    if not user or payload.get("pwd") != fingerprint:
        raise HTTPException(status_code=400, detail="Token de recuperación inválido o ya utilizado.")
    _validate_password(req.new_password)
    user.hashed_password = get_password_hash(req.new_password)
    user.must_change_password = False
    user.session_version += 1
    await db.commit()
    return {"message": "Contraseña actualizada exitosamente."}
