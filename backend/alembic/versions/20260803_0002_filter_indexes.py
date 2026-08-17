"""Índices para filtros y relaciones frecuentes."""
from alembic import op

revision = "20260803_0002"
down_revision = "20260803_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    statements = [
        "CREATE INDEX IF NOT EXISTS ix_lineas_estado ON lineas (estado)",
        "CREATE INDEX IF NOT EXISTS ix_lineas_ciudad_id ON lineas (ciudad_id)",
        "CREATE INDEX IF NOT EXISTS ix_lineas_operadora_id ON lineas (operadora_id)",
        "CREATE INDEX IF NOT EXISTS ix_lineas_plan_id ON lineas (plan_id)",
        "CREATE INDEX IF NOT EXISTS ix_lineas_empleado_id ON lineas (empleado_id)",
        "CREATE INDEX IF NOT EXISTS ix_equipos_estado ON equipos (estado)",
        "CREATE INDEX IF NOT EXISTS ix_equipos_empleado_id ON equipos (empleado_id)",
        "CREATE INDEX IF NOT EXISTS ix_empleados_estado ON empleados (estado)",
        "CREATE INDEX IF NOT EXISTS ix_empleados_area_id ON empleados (area_id)",
        "CREATE INDEX IF NOT EXISTS ix_usuarios_estado ON usuarios (estado)",
    ]
    for statement in statements:
        op.execute(statement)


def downgrade() -> None:
    for name in ["ix_lineas_estado", "ix_lineas_ciudad_id", "ix_lineas_operadora_id", "ix_lineas_plan_id", "ix_lineas_empleado_id", "ix_equipos_estado", "ix_equipos_empleado_id", "ix_empleados_estado", "ix_empleados_area_id", "ix_usuarios_estado"]:
        op.execute(f"DROP INDEX IF EXISTS {name}")
