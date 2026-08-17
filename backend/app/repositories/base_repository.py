from typing import Generic, TypeVar, Type, List, Optional, Any, Dict, Union
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update, delete, func
from app.database.database import Base

ModelType = TypeVar("ModelType", bound=Base)

class BaseRepository(Generic[ModelType]):
    def __init__(self, model: Type[ModelType]):
        self.model = model

    async def get(self, db: AsyncSession, id: Any) -> Optional[ModelType]:
        stmt = select(self.model).where(self.model.id == id)
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_multi(
        self, db: AsyncSession, *, skip: int = 0, limit: int = 100
    ) -> List[ModelType]:
        stmt = select(self.model).offset(skip).limit(limit)
        result = await db.execute(stmt)
        return list(result.scalars().all())

    async def create(self, db: AsyncSession, *, obj_in_data: Dict[str, Any], current_user_id: Optional[int] = None) -> ModelType:
        # Agregar datos de auditoría si corresponde
        if hasattr(self.model, "created_by") and current_user_id is not None:
            obj_in_data["created_by"] = current_user_id
            
        db_obj = self.model(**obj_in_data)
        db.add(db_obj)
        await db.flush() # flush para obtener el ID sin commitear aún la transacción
        return db_obj

    async def update(
        self,
        db: AsyncSession,
        *,
        db_obj: ModelType,
        obj_in_data: Union[Dict[str, Any], Any],
        current_user_id: Optional[int] = None
    ) -> ModelType:
        if isinstance(obj_in_data, dict):
            update_data = obj_in_data
        else:
            update_data = obj_in_data.model_dump(exclude_unset=True)
            
        # Agregar datos de auditoría si corresponde
        if hasattr(self.model, "updated_by") and current_user_id is not None:
            update_data["updated_by"] = current_user_id
            
        for field in update_data:
            if hasattr(db_obj, field):
                setattr(db_obj, field, update_data[field])
                
        if hasattr(db_obj, "updated_at"):
            from datetime import datetime
            setattr(db_obj, "updated_at", datetime.utcnow())

        db.add(db_obj)
        await db.flush()
        return db_obj

    async def remove(self, db: AsyncSession, *, id: Any) -> Optional[ModelType]:
        db_obj = await self.get(db, id)
        if db_obj:
            await db.delete(db_obj)
            await db.flush()
        return db_obj

    async def count(self, db: AsyncSession) -> int:
        stmt = select(func.count()).select_from(self.model)
        result = await db.execute(stmt)
        return result.scalar() or 0
