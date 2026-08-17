import asyncio
import logging

from app.services.backup_service import create_backup

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("backup-scheduler")


async def main() -> None:
    while True:
        try:
            metadata = await asyncio.to_thread(create_backup)
            logger.info("Backup diario verificado: %s", metadata["filename"])
        except Exception:
            logger.exception("Falló el backup diario")
        await asyncio.sleep(24 * 60 * 60)


if __name__ == "__main__":
    asyncio.run(main())
