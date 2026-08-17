import uvicorn
import os
import sys
import subprocess

if __name__ == "__main__":
    # Agregar el directorio actual al path para evitar errores de importación
    sys.path.append(os.path.dirname(os.path.abspath(__file__)))
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], check=True)
    
    print("Iniciando el servidor de desarrollo FastAPI en http://localhost:8000")
    print("Documentación Swagger disponible en: http://localhost:8000/docs")
    
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
