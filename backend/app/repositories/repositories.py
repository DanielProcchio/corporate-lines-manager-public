from typing import List, Optional, Any, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload, joinedload
from sqlalchemy import select, func, or_, and_

from app.repositories.base_repository import BaseRepository
from app.models.models import Role, Ciudad, Operadora, Plan, Usuario, Equipo, Linea, Historial, Adjunto, Importacion, Empleado, Area

class RoleRepository(BaseRepository[Role]):
    def __init__(self):
        super().__init__(Role)

    async def get_by_name(self, db: AsyncSession, nombre: str) -> Optional[Role]:
        stmt = select(Role).where(Role.nombre == nombre)
        res = await db.execute(stmt)
        return res.scalar_one_or_none()


class CiudadRepository(BaseRepository[Ciudad]):
    def __init__(self):
        super().__init__(Ciudad)


class AreaRepository(BaseRepository[Area]):
    def __init__(self):
        super().__init__(Area)

    async def get_by_name(self, db: AsyncSession, nombre: str) -> Optional[Area]:
        stmt = select(Area).where(Area.nombre == nombre)
        res = await db.execute(stmt)
        return res.scalar_one_or_none()


class OperadoraRepository(BaseRepository[Operadora]):
    def __init__(self):
        super().__init__(Operadora)

    async def get_by_name(self, db: AsyncSession, nombre: str) -> Optional[Operadora]:
        stmt = select(Operadora).where(func.lower(Operadora.nombre) == func.lower(nombre))
        res = await db.execute(stmt)
        return res.scalar_one_or_none()


class PlanRepository(BaseRepository[Plan]):
    def __init__(self):
        super().__init__(Plan)

    async def get_by_name_and_op(self, db: AsyncSession, nombre: str, operadora_id: int) -> Optional[Plan]:
        stmt = select(Plan).where(
            and_(
                func.lower(Plan.nombre) == func.lower(nombre),
                Plan.operadora_id == operadora_id
            )
        )
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def get_all_with_relations(self, db: AsyncSession) -> List[Plan]:
        stmt = select(Plan).options(joinedload(Plan.operadora))
        res = await db.execute(stmt)
        return list(res.scalars().all())


class UsuarioRepository(BaseRepository[Usuario]):
    def __init__(self):
        super().__init__(Usuario)

    async def get_by_email(self, db: AsyncSession, email: str) -> Optional[Usuario]:
        stmt = (
            select(Usuario)
            .where(Usuario.email == email)
            .options(
                selectinload(Usuario.roles),
                joinedload(Usuario.ciudad),
                joinedload(Usuario.area),
                joinedload(Usuario.jefe)
            )
        )
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def get_all_with_relations(self, db: AsyncSession, skip: int = 0, limit: int = 1000) -> List[Usuario]:
        stmt = (
            select(Usuario)
            .options(
                selectinload(Usuario.roles),
                joinedload(Usuario.ciudad),
                joinedload(Usuario.area),
                joinedload(Usuario.jefe)
            )
            .offset(skip)
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())


class EmpleadoRepository(BaseRepository[Empleado]):
    def __init__(self):
        super().__init__(Empleado)

    async def get_by_email(self, db: AsyncSession, email: str) -> Optional[Empleado]:
        stmt = (
            select(Empleado)
            .where(Empleado.email == email)
            .options(
                joinedload(Empleado.ciudad),
                joinedload(Empleado.area),
                joinedload(Empleado.jefe)
            )
        )
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def get_all_with_relations(self, db: AsyncSession, skip: int = 0, limit: int = 1000) -> List[Empleado]:
        stmt = (
            select(Empleado)
            .options(
                joinedload(Empleado.ciudad),
                joinedload(Empleado.area),
                joinedload(Empleado.jefe)
            )
            .offset(skip)
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())


class EquipoRepository(BaseRepository[Equipo]):
    def __init__(self):
        super().__init__(Equipo)

    async def get_by_imei(self, db: AsyncSession, imei: str) -> Optional[Equipo]:
        stmt = select(Equipo).where(Equipo.imei == imei)
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def get_by_serie(self, db: AsyncSession, serial: str) -> Optional[Equipo]:
        stmt = select(Equipo).where(Equipo.numero_serie == serial)
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def get_all_with_relations(self, db: AsyncSession, skip: int = 0, limit: int = 1000) -> List[Equipo]:
        stmt = (
            select(Equipo)
            .options(joinedload(Equipo.empleado).joinedload(Empleado.area))
            .offset(skip)
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())


class LineaRepository(BaseRepository[Linea]):
    def __init__(self):
        super().__init__(Linea)

    async def get_by_numero(self, db: AsyncSession, numero: str) -> Optional[Linea]:
        stmt = select(Linea).where(Linea.numero == numero)
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def get_by_iccid(self, db: AsyncSession, iccid: str) -> Optional[Linea]:
        stmt = select(Linea).where(Linea.iccid == iccid)
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def get_all_with_relations(self, db: AsyncSession, skip: int = 0, limit: int = 2000) -> List[Linea]:
        stmt = (
            select(Linea)
            .options(
                joinedload(Linea.operadora),
                joinedload(Linea.ciudad),
                joinedload(Linea.plan),
                joinedload(Linea.empleado).joinedload(Empleado.area),
                joinedload(Linea.equipo)
            )
            .offset(skip)
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())


class HistorialRepository(BaseRepository[Historial]):
    def __init__(self):
        super().__init__(Historial)

    async def get_all_with_relations(self, db: AsyncSession, skip: int = 0, limit: int = 200) -> List[Historial]:
        stmt = (
            select(Historial)
            .options(joinedload(Historial.usuario_realizo).joinedload(Usuario.area))
            .order_by(Historial.fecha_hora.desc())
            .offset(skip)
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())


class AdjuntoRepository(BaseRepository[Adjunto]):
    def __init__(self):
        super().__init__(Adjunto)


class ImportacionRepository(BaseRepository[Importacion]):
    def __init__(self):
        super().__init__(Importacion)

    async def get_all_with_relations(self, db: AsyncSession, skip: int = 0, limit: int = 100) -> List[Importacion]:
        stmt = (
            select(Importacion)
            .options(joinedload(Importacion.usuario).joinedload(Usuario.area))
            .order_by(Importacion.fecha_hora.desc())
            .offset(skip)
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())
