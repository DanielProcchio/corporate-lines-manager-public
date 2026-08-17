import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.database import engine, Base, async_session
from app.models.models import Role, Usuario
from app.security.security import get_password_hash
from app.config.config import settings

async def seed_data():
    if not settings.INITIAL_ADMIN_PASSWORD:
        raise RuntimeError("INITIAL_ADMIN_PASSWORD es obligatoria para crear el administrador inicial.")

    async with async_session() as session:
        # Si ya existe el administrador, no re-sembrar
        stmt = select(Usuario).where(Usuario.email == settings.INITIAL_ADMIN_EMAIL)
        res = await session.execute(stmt)
        if res.scalar_one_or_none():
            print("La base de datos ya está inicializada. Se omite el seed.")
            return

        # 1. Seed de Áreas
        from app.models.models import Area
        areas_data = [
            "Administración",
            "Operaciones",
            "Ventas y Comercial",
            "Recursos Humanos",
            "Finanzas y Contabilidad",
            "Logística y Almacenes",
            "Tecnología y TI",
            "Mantenimiento y Servicios",
            "Obras y Construcción",
            "Seguridad y Salud Ocupacional"
        ]
        areas_dict = {}
        for a_name in areas_data:
            stmt = select(Area).where(Area.nombre == a_name)
            res = await session.execute(stmt)
            area = res.scalar_one_or_none()
            if not area:
                area = Area(nombre=a_name)
                session.add(area)
                await session.flush()
                print(f"Área '{a_name}' creada.")
            areas_dict[a_name] = area

        # 2. Seed de Roles
        roles_data = ["Administrador", "Supervisor", "Consulta"]
        roles_dict = {}
        for r_name in roles_data:
            stmt = select(Role).where(Role.nombre == r_name)
            res = await session.execute(stmt)
            role = res.scalar_one_or_none()
            if not role:
                role = Role(nombre=r_name)
                session.add(role)
                await session.flush()
                print(f"Rol '{r_name}' creado.")
            roles_dict[r_name] = role

        # 3. Seed de Administrador Inicial
        admin_user = Usuario(
            nombre="Administrador",
            apellido="Sistema",
            email=settings.INITIAL_ADMIN_EMAIL,
            hashed_password=get_password_hash(settings.INITIAL_ADMIN_PASSWORD),
            cargo="Administrador TI",
            area_id=areas_dict["Tecnología y TI"].id,
            ciudad_id=None,
            departamento=None,
            centro_costo="CC-TEC-001",
            estado="Activo",
            must_change_password=True
        )
        admin_user.roles.append(roles_dict["Administrador"])
        session.add(admin_user)
        await session.flush()
        print(f"Usuario administrador inicial '{settings.INITIAL_ADMIN_EMAIL}' creado.")
        
        await session.commit()
        print("Base de datos sembrada con roles, áreas y administrador inicial.")

if __name__ == "__main__":
    asyncio.run(seed_data())
