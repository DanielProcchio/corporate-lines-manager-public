import math
from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from app.database.database import get_db
from app.models.models import Empleado, Equipo, Historial, Linea, Usuario
from app.schemas.schemas import EmpleadoResponse, EquipoResponse, HistorialResponse, LineaResponse, UsuarioResponse
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/v2", tags=["API v2 paginada"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])


def _page(items: list, total: int, page: int, page_size: int) -> dict:
    return {"items": items, "page": page, "page_size": page_size, "total": total, "pages": math.ceil(total / page_size) if total else 0}


@router.get("/lineas")
async def list_lineas(
    page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=200),
    q: str | None = None, estado: str | None = None, ciudad_id: int | None = None,
    operadora_id: int | None = None, plan_id: int | None = None, area_id: int | None = None,
    order: Literal["numero", "estado", "costo_mensual", "created_at"] = "numero",
    direction: Literal["asc", "desc"] = "asc",
    db: AsyncSession = Depends(get_db), current_user: Usuario = Depends(check_any_role),
):
    filters = []
    if q:
        pattern = f"%{q.strip()}%"
        filters.append(or_(Linea.numero.ilike(pattern), Linea.iccid.ilike(pattern)))
    if estado: filters.append(Linea.estado == estado)
    if ciudad_id: filters.append(Linea.ciudad_id == ciudad_id)
    if operadora_id: filters.append(Linea.operadora_id == operadora_id)
    if plan_id: filters.append(Linea.plan_id == plan_id)
    if area_id: filters.append(Linea.empleado.has(Empleado.area_id == area_id))
    total = await db.scalar(select(func.count(Linea.id)).where(*filters)) or 0
    order_column = getattr(Linea, order)
    stmt = select(Linea).where(*filters).options(
        joinedload(Linea.operadora), joinedload(Linea.ciudad), joinedload(Linea.plan),
        joinedload(Linea.empleado).joinedload(Empleado.area), joinedload(Linea.equipo),
    ).order_by(order_column.desc() if direction == "desc" else order_column.asc()).offset((page - 1) * page_size).limit(page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return _page([LineaResponse.model_validate(row) for row in rows], total, page, page_size)


@router.get("/empleados")
async def list_empleados(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=200), q: str | None = None, estado: str | None = None, db: AsyncSession = Depends(get_db), current_user: Usuario = Depends(check_any_role)):
    filters = []
    if q:
        pattern = f"%{q.strip()}%"
        filters.append(or_(Empleado.nombre.ilike(pattern), Empleado.apellido.ilike(pattern), Empleado.email.ilike(pattern)))
    if estado: filters.append(Empleado.estado == estado)
    total = await db.scalar(select(func.count(Empleado.id)).where(*filters)) or 0
    stmt = select(Empleado).where(*filters).options(joinedload(Empleado.ciudad), joinedload(Empleado.area), joinedload(Empleado.jefe).joinedload(Empleado.area)).order_by(Empleado.apellido, Empleado.nombre).offset((page - 1) * page_size).limit(page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return _page([EmpleadoResponse.model_validate(row) for row in rows], total, page, page_size)


@router.get("/equipos")
async def list_equipos(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=200), q: str | None = None, estado: str | None = None, db: AsyncSession = Depends(get_db), current_user: Usuario = Depends(check_any_role)):
    filters = []
    if q:
        pattern = f"%{q.strip()}%"
        filters.append(or_(Equipo.imei.ilike(pattern), Equipo.numero_serie.ilike(pattern), Equipo.marca.ilike(pattern), Equipo.modelo.ilike(pattern)))
    if estado: filters.append(Equipo.estado == estado)
    total = await db.scalar(select(func.count(Equipo.id)).where(*filters)) or 0
    stmt = select(Equipo).where(*filters).options(joinedload(Equipo.empleado).joinedload(Empleado.area)).order_by(Equipo.marca, Equipo.modelo).offset((page - 1) * page_size).limit(page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return _page([EquipoResponse.model_validate(row) for row in rows], total, page, page_size)


@router.get("/usuarios")
async def list_usuarios(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=200), q: str | None = None, estado: str | None = None, db: AsyncSession = Depends(get_db), current_user: Usuario = Depends(check_any_role)):
    filters = []
    if q:
        pattern = f"%{q.strip()}%"
        filters.append(or_(Usuario.nombre.ilike(pattern), Usuario.apellido.ilike(pattern), Usuario.email.ilike(pattern)))
    if estado: filters.append(Usuario.estado == estado)
    total = await db.scalar(select(func.count(Usuario.id)).where(*filters)) or 0
    stmt = select(Usuario).where(*filters).options(selectinload(Usuario.roles), joinedload(Usuario.ciudad), joinedload(Usuario.area), joinedload(Usuario.jefe).joinedload(Usuario.area)).order_by(Usuario.apellido, Usuario.nombre).offset((page - 1) * page_size).limit(page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return _page([UsuarioResponse.model_validate(row) for row in rows], total, page, page_size)


@router.get("/historial")
async def list_historial(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=200), accion: str | None = None, db: AsyncSession = Depends(get_db), current_user: Usuario = Depends(check_any_role)):
    filters = [Historial.accion.ilike(f"%{accion.strip()}%")] if accion else []
    total = await db.scalar(select(func.count(Historial.id)).where(*filters)) or 0
    stmt = select(Historial).where(*filters).options(joinedload(Historial.usuario_realizo).joinedload(Usuario.area)).order_by(Historial.fecha_hora.desc()).offset((page - 1) * page_size).limit(page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return _page([HistorialResponse.model_validate(row) for row in rows], total, page, page_size)
