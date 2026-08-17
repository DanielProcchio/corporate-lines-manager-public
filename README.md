# Corporate Lines Manager

Aplicación web de código abierto para administrar líneas telefónicas corporativas, empleados, equipos, planes, operadoras y asignaciones.

La edición pública es neutral: no contiene nombres, logotipos, dominios, credenciales ni datos de una empresa real. La identidad visible y el dominio de correo se configuran mediante variables de entorno.

## Funcionalidades

- Inventario y asignación de líneas telefónicas.
- Administración de empleados, usuarios, equipos, planes y operadoras.
- Roles de Administrador, Supervisor y Consulta.
- Importación desde Excel y generación de reportes.
- Historial de cambios y trazabilidad.
- Backups cifrados y restauración controlada.
- Autenticación, renovación de sesión y recuperación de contraseña.

## Tecnologías

- Frontend: React, Vite, Bootstrap y Axios.
- Backend: FastAPI, SQLAlchemy y Alembic.
- Base de datos: PostgreSQL.
- Producción: Docker Compose, Nginx y Caddy.
- Calidad: Pytest, Ruff, Oxlint y GitHub Actions.

## Desarrollo local

Requisitos: Python 3.13, Node.js 22 y PostgreSQL.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edita .env antes de iniciar.
python run.py
```

La API queda disponible en `http://localhost:8000` y Swagger en `http://localhost:8000/docs`.

### Frontend

En otra terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

La interfaz queda disponible en `http://localhost:5173`.

## Personalización

Variables principales del frontend:

```env
VITE_API_URL=http://localhost:8000/api
VITE_APP_NAME=Corporate Lines Manager
VITE_COMPANY_NAME=Mi Empresa
VITE_EMAIL_DOMAIN=empresa.com
```

El backend utiliza `COMPANY_EMAIL_DOMAIN` para completar correos ingresados sin dominio. Las contraseñas, claves y credenciales reales deben permanecer únicamente en archivos `.env` ignorados por Git o en el gestor de secretos del entorno.

## Producción

Consulta [docs/PRODUCTION.md](docs/PRODUCTION.md). La configuración incluida levanta PostgreSQL, FastAPI, React/Nginx, un trabajador de backups y Caddy con HTTPS.

```bash
cp .env.example .env
# Sustituye todos los valores de ejemplo.
mkdir -p backups uploads
sudo chown -R 10001:10001 backups uploads
sudo docker compose up -d --build
```

## Pruebas

```powershell
cd backend
pip install -r requirements-dev.txt
pytest -q
```

```powershell
cd frontend
npm run lint
npm run build
```

## Licencia

Distribuido bajo la licencia MIT. Consulta [LICENSE](LICENSE).
