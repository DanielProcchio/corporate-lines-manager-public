import pandas as pd
import os

# Definir las columnas en el orden esperado por el import_service
columns = [
    "Número",
    "ICCID",
    "Operadora",
    "Estado",
    "Ciudad",
    "Departamento",
    "País",
    "Plan",
    "Costo Mensual",
    "Saldo Disponible",
    "Crédito",
    "Megas",
    "Minutos",
    "SMS",
    "Usuario Email",
    "IMEI",
    "Factura",
    "Contrato",
    "Notas"
]

# Datos de muestra explicativos para guiar al usuario
data = [
    {
        "Número": "76000101",
        "ICCID": "8959100100100000001",
        "Operadora": "Tigo",
        "Estado": "Vigente",
        "Ciudad": "Santa Cruz de la Sierra",
        "Departamento": "Santa Cruz",
        "País": "Bolivia",
        "Plan": "Plan Tigo Ilimitado Oro",
        "Costo Mensual": 299.00,
        "Saldo Disponible": 50.00,
        "Crédito": 0.00,
        "Megas": 50000,
        "Minutos": 1000,
        "SMS": 500,
        "Usuario Email": "admin@empresa.com",
        "IMEI": "358901234567890",
        "Factura": "F-2026-9901",
        "Contrato": "CONTRATO-TIGO-01",
        "Notas": "Línea de muestra para el administrador del sistema. Nota: la operadora, ciudad, plan, usuario y equipo (IMEI) correspondientes ya deben estar creados en el sistema antes de importar esta línea para evitar errores de llave foránea."
    },
    {
        "Número": "72000201",
        "ICCID": "8959100200200000001",
        "Operadora": "Entel",
        "Estado": "Corte temporal",
        "Ciudad": "La Paz",
        "Departamento": "La Paz",
        "País": "Bolivia",
        "Plan": "Plan Entel Corp Premium",
        "Costo Mensual": 250.00,
        "Saldo Disponible": 0.00,
        "Crédito": 0.00,
        "Megas": 40000,
        "Minutos": 800,
        "SMS": 400,
        "Usuario Email": "supervisor@empresa.com",
        "IMEI": "358901234567891",
        "Factura": "F-2026-9902",
        "Contrato": "CONTRATO-ENTEL-02",
        "Notas": "Línea de muestra en corte temporal para el supervisor."
    }
]

df = pd.DataFrame(data, columns=columns)

# Guardar en la raíz del proyecto para fácil acceso
output_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "plantilla_importacion.xlsx")

# Escribir con formato básico usando pandas/openpyxl
with pd.ExcelWriter(output_path, engine="openpyxl") as writer:
    df.to_excel(writer, sheet_name="Líneas Importación", index=False)
    
    # Obtener el workbook y worksheet para ajustar anchos
    workbook = writer.book
    worksheet = writer.sheets["Líneas Importación"]
    
    # Ajustar el ancho de las columnas de forma automática
    for col in worksheet.columns:
        # Extrae letras de la columna y el máximo de largo de texto
        max_len = max(len(str(val or '')) for val in [col[i].value for i in range(len(col))])
        col_letter = col[0].column_letter
        worksheet.column_dimensions[col_letter].width = max(max_len + 3, 12)

print(f"Plantilla creada exitosamente en: {output_path}")
