# Operación en producción

## Preparación

1. Apunte el dominio al servidor Ubuntu y permita TCP 80/443 en el firewall.
2. Copie `.env.example` a `.env`.
3. Sustituya todos los valores `change-this-*`.
4. Genere los secretos:

```bash
openssl rand -hex 48
python3 -c "import base64,secrets; print(base64.urlsafe_b64encode(secrets.token_bytes(32)).decode())"
```

El primer valor corresponde a `SECRET_KEY`; el segundo, a `BACKUP_ENCRYPTION_KEY`. La clave de backups debe guardarse fuera del servidor: sin ella no es posible restaurarlos.

Para habilitar recuperación de contraseña configure `PASSWORD_RESET_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM`. Mientras falten esos valores el endpoint responde 503 y nunca escribe tokens en logs.

## Despliegue

```bash
mkdir -p backups uploads
sudo chown -R 10001:10001 backups uploads
sudo docker compose up -d --build
```

Caddy obtiene y renueva TLS automáticamente. Solo deben quedar publicados 80/443; PostgreSQL y FastAPI permanecen dentro de la red Docker. Alembic aplica las migraciones antes de iniciar la API.

## Backups

`backup-worker` crea una copia cifrada cada 24 horas, la verifica con `pg_restore --list` y elimina copias de más de 30 días. El Administrador también puede crear y descargar una copia desde la aplicación.

Compruebe el estado con:

```bash
docker compose logs --tail=100 backup-worker
```

Prueba de restauración en una base temporal:

```bash
docker compose exec db createdb -U "$DB_USER" corporate_phones_restore_test
docker compose exec backend python -m app.services.restore_backup /app/backups/ARCHIVO.dump.enc --target-database corporate_phones_restore_test
```

Restaurar sobre producción exige además `--allow-production`, debe hacerse con la aplicación detenida y solo después de validar una restauración temporal.

## Actualizaciones y reversión

1. Descargue una copia manual y confirme que figura como verificada.
2. Conserve el identificador de la imagen o commit actual.
3. Ejecute `docker compose build` y `docker compose up -d`.
4. Verifique `/api/health/ready`, login, dashboard y un listado.
5. Ante un fallo, vuelva al commit/imagen anterior. No revierta una migración destructiva sin restaurar primero una copia validada.

## Monitoreo mínimo

- Alertar cuando `/api/health/ready` devuelva un estado distinto de 200.
- Revisar espacio disponible y fecha del último backup diariamente.
- Rotar los logs de Docker en el host.
- No registrar ni compartir `SECRET_KEY`, `BACKUP_ENCRYPTION_KEY`, contraseñas o tokens.
