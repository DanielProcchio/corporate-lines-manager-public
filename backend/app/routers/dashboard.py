from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from sqlalchemy.orm import joinedload
from decimal import Decimal
from typing import Dict, Any, List

from app.database.database import get_db
from app.models.models import Linea, Equipo, Usuario, Ciudad, Operadora, Empleado
from app.schemas.schemas import DashboardSummary
from app.security.dependencies import RoleChecker

router = APIRouter(prefix="/dashboard", tags=["Dashboard Estadísticas"])
check_any_role = RoleChecker(["Administrador", "Supervisor", "Consulta"])

@router.get("", response_model=DashboardSummary)
async def get_dashboard_summary(
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(check_any_role)
):
    # 1. Total líneas y conteos por estado
    stmt_lineas = select(
        func.count(Linea.id),
        func.sum(func.coalesce(Linea.costo_mensual, 0) + func.coalesce(Linea.gasto_reserva, 0))
    )
    res_lineas = await db.execute(stmt_lineas)
    total_lineas, total_costo = res_lineas.first() or (0, 0)
    total_costo = Decimal(str(total_costo or 0.0))

    # Conteo por estado
    estados_lineas = ["Vigente", "Corte temporal", "Retirado"]
    counts_lineas = {}
    for est in estados_lineas:
        stmt = select(func.count(Linea.id)).where(Linea.estado == est)
        res = await db.execute(stmt)
        counts_lineas[est] = res.scalar() or 0

    # 2. Total equipos y conteos por estado
    stmt_equipos = select(func.count(Equipo.id))
    res_equipos = await db.execute(stmt_equipos)
    total_equipos = res_equipos.scalar() or 0

    stmt_eq_disp = select(func.count(Equipo.id)).where(Equipo.estado == "Disponible")
    res_eq_disp = await db.execute(stmt_eq_disp)
    eq_disp = res_eq_disp.scalar() or 0

    stmt_eq_asig = select(func.count(Equipo.id)).where(Equipo.estado == "Asignado")
    res_eq_asig = await db.execute(stmt_eq_asig)
    eq_asig = res_eq_asig.scalar() or 0

    # 3. Consumo por ciudad (Líneas Activas)
    stmt_ciudad = (
        select(Ciudad.nombre, func.sum(Linea.costo_mensual + Linea.gasto_reserva))
        .join(Linea, Linea.ciudad_id == Ciudad.id)
        .where(Linea.estado == "Vigente")
        .group_by(Ciudad.nombre)
    )
    res_ciudad = await db.execute(stmt_ciudad)
    consumo_ciudad = [{"name": r[0], "value": float(r[1] or 0.0)} for r in res_ciudad.all()]

    # 5. Consumo por área (Líneas Activas)
    from app.models.models import Area
    stmt_area = (
        select(Area.nombre, func.sum(Linea.costo_mensual + Linea.gasto_reserva))
        .select_from(Linea)
        .join(Empleado, Linea.empleado_id == Empleado.id)
        .join(Area, Empleado.area_id == Area.id)
        .where(Linea.estado == "Vigente")
        .group_by(Area.nombre)
    )
    res_area = await db.execute(stmt_area)
    consumo_area = [
        {"name": r[0] if r[0] else "Sin área", "value": float(r[1] or 0.0)}
        for r in res_area.all()
    ]

    return {
        "total_lineas": total_lineas,
        "lineas_vigentes": counts_lineas["Vigente"],
        "lineas_corte_temporal": counts_lineas["Corte temporal"],
        "lineas_retiradas": counts_lineas["Retirado"],
        "total_equipos": total_equipos,
        "equipos_disponibles": eq_disp,
        "equipos_asignados": eq_asig,
        "costo_mensual_total": total_costo,
        "consumo_por_ciudad": consumo_ciudad,
        "consumo_por_area": consumo_area
    }
