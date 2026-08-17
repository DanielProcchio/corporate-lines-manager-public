import pandas as pd
import numpy as np
import os
import io
from datetime import datetime, date
from decimal import Decimal
from typing import List, Dict, Any, Tuple, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.models import Linea, Usuario, Equipo, Plan, Operadora, Ciudad, Historial, Importacion, Empleado
from app.repositories.repositories import (
    LineaRepository, EmpleadoRepository, EquipoRepository,
    PlanRepository, OperadoraRepository, CiudadRepository
)
from app.config.config import settings

class ImportService:
    def __init__(self):
        self.linea_repo = LineaRepository()
        self.empleado_repo = EmpleadoRepository()
        self.equipo_repo = EquipoRepository()
        self.plan_repo = PlanRepository()
        self.operadora_repo = OperadoraRepository()
        self.ciudad_repo = CiudadRepository()

    async def process_excel(
        self,
        db: AsyncSession,
        file_content: bytes,
        filename: str,
        current_user_id: int,
        crear_entidades: bool = False,
        actualizar_existentes: bool = True
    ) -> Dict[str, Any]:
        
        # Leer Excel usando pandas
        try:
            df = pd.read_excel(io.BytesIO(file_content))
        except Exception as e:
            return {
                "success": False,
                "error": f"No se pudo leer el archivo Excel: {str(e)}",
                "registros_insertados": 0,
                "registros_actualizados": 0,
                "registros_omitidos": 0,
                "detalles_errores": []
            }

        # Estandarizar columnas del Excel a nombres esperados
        df.columns = [c.strip().lower() for c in df.columns]
        
        # Lista de mapeos de columnas
        column_mapping = {
            "numero": ["numero", "número", "telefono", "teléfono", "linea", "línea"],
            "iccid": ["iccid", "sim", "chip"],
            "operadora": ["operadora", "compañia", "compañía", "carrier"],
            "estado": ["estado", "status"],
            "ciudad": ["ciudad", "city"],
            "departamento": ["departamento", "depto"],
            "pais": ["pais", "país"],
            "plan": ["plan", "plan contratado", "nombre plan"],
            "costo": ["costo", "costo mensual", "tarifa"],
            "saldo": ["saldo", "saldo disponible"],
            "credito": ["credito", "crédito"],
            "megas": ["megas", "datos", "gb"],
            "minutos": ["minutos", "mins"],
            "sms": ["sms", "mensajes"],
            "usuario_email": ["usuario email", "email usuario", "correo usuario", "usuario", "asignado a"],
            "imei": ["imei", "equipo", "celular imei"],
            "factura": ["factura", "factura nro"],
            "contrato": ["contrato"],
            "notas": ["notas", "observaciones", "detalle"]
        }

        # Mapear columnas reales del DataFrame
        mapped_df = pd.DataFrame()
        for internal_col, aliases in column_mapping.items():
            found_col = None
            for alias in aliases:
                if alias in df.columns:
                    found_col = alias
                    break
            if found_col is not None:
                mapped_df[internal_col] = df[found_col]
            else:
                mapped_df[internal_col] = None

        errors_log = []
        inserted_count = 0
        updated_count = 0
        omitted_count = 0

        # Para detectar duplicados en el propio archivo
        seen_numeros = set()
        seen_iccids = set()

        for index, row in mapped_df.iterrows():
            row_num = index + 2  # Fila en el Excel (1-indexed + header)
            
            # Obtener y limpiar número telefónico
            numero_val = str(row["numero"]).strip() if pd.notna(row["numero"]) else None
            iccid_val = str(row["iccid"]).strip() if pd.notna(row["iccid"]) else None

            if not numero_val or numero_val == 'None' or numero_val == '':
                errors_log.append({"fila": row_num, "columna": "Numero", "error": "El número telefónico es obligatorio."})
                omitted_count += 1
                continue

            if not iccid_val or iccid_val == 'None' or iccid_val == '':
                errors_log.append({"fila": row_num, "columna": "ICCID", "error": "El ICCID es obligatorio."})
                omitted_count += 1
                continue

            # Validar duplicados en el propio archivo
            if numero_val in seen_numeros:
                errors_log.append({"fila": row_num, "columna": "Numero", "error": f"Número duplicado en la fila del mismo archivo: {numero_val}."})
                omitted_count += 1
                continue
            if iccid_val in seen_iccids:
                errors_log.append({"fila": row_num, "columna": "ICCID", "error": f"ICCID duplicado en la fila del mismo archivo: {iccid_val}."})
                omitted_count += 1
                continue

            seen_numeros.add(numero_val)
            seen_iccids.add(iccid_val)

            # --- VALIDACIONES DE ENTIDADES RELACIONADAS ---
            
            # 1. Operadora
            op_name = str(row["operadora"]).strip() if pd.notna(row["operadora"]) else None
            operadora_obj = None
            if op_name:
                operadora_obj = await self.operadora_repo.get_by_name(db, op_name)
                if not operadora_obj:
                    if crear_entidades:
                        operadora_obj = await self.operadora_repo.create(db, obj_in_data={"nombre": op_name}, current_user_id=current_user_id)
                        print(f"Creada operadora faltante: {op_name}")
                    else:
                        errors_log.append({"fila": row_num, "columna": "Operadora", "error": f"Operadora '{op_name}' no registrada."})
                        omitted_count += 1
                        continue
            else:
                errors_log.append({"fila": row_num, "columna": "Operadora", "error": "La operadora es obligatoria."})
                omitted_count += 1
                continue

            # 2. Ciudad
            ciudad_name = str(row["ciudad"]).strip() if pd.notna(row["ciudad"]) else None
            ciudad_obj = None
            if ciudad_name:
                stmt_c = select(Ciudad).where(func.lower(Ciudad.nombre) == func.lower(ciudad_name))
                res_c = await db.execute(stmt_c)
                ciudad_obj = res_c.scalar_one_or_none()
                if not ciudad_obj:
                    if crear_entidades:
                        dept_val = str(row["departamento"]).strip() if pd.notna(row["departamento"]) else ciudad_name
                        pais_val = str(row["pais"]).strip() if pd.notna(row["pais"]) else "Bolivia"
                        ciudad_obj = await self.ciudad_repo.create(db, obj_in_data={
                            "nombre": ciudad_name,
                            "departamento": dept_val,
                            "pais": pais_val
                        }, current_user_id=current_user_id)
                        print(f"Creada ciudad faltante: {ciudad_name}")
                    else:
                        errors_log.append({"fila": row_num, "columna": "Ciudad", "error": f"Ciudad '{ciudad_name}' no registrada."})
                        omitted_count += 1
                        continue
            else:
                errors_log.append({"fila": row_num, "columna": "Ciudad", "error": "La ciudad es obligatoria."})
                omitted_count += 1
                continue

            # 3. Plan
            plan_name = str(row["plan"]).strip() if pd.notna(row["plan"]) else None
            if not plan_name:
                plan_name = "Sin plan"

            plan_obj = await self.plan_repo.get_by_name_and_op(db, plan_name, operadora_obj.id)
            if not plan_obj:
                if crear_entidades or plan_name == "Sin plan":
                    costo_val = Decimal(str(row["costo"])) if pd.notna(row["costo"]) else Decimal("0.00")
                    megas_val = int(row["megas"]) if pd.notna(row["megas"]) and str(row["megas"]).isdigit() else 0
                    mins_val = int(row["minutos"]) if pd.notna(row["minutos"]) and str(row["minutos"]).isdigit() else 0
                    sms_val = int(row["sms"]) if pd.notna(row["sms"]) and str(row["sms"]).isdigit() else 0

                    plan_obj = await self.plan_repo.create(db, obj_in_data={
                        "nombre": plan_name,
                        "operadora_id": operadora_obj.id,
                        "costo": costo_val,
                        "megas": megas_val,
                        "minutos": mins_val,
                        "sms": sms_val,
                        "descripcion": f"Plan '{plan_name}' auto-creado durante importación."
                    }, current_user_id=current_user_id)
                    print(f"Creado plan faltante: {plan_name}")
                else:
                    errors_log.append({"fila": row_num, "columna": "Plan", "error": f"Plan '{plan_name}' no existe para la operadora '{op_name}'."})
                    omitted_count += 1
                    continue

            # 4. Empleado asignado (por correo)
            emp_email = str(row["usuario_email"]).strip() if pd.notna(row["usuario_email"]) else None
            empleado_obj = None
            if emp_email:
                if "@" not in emp_email:
                    emp_email = f"{emp_email}@{settings.COMPANY_EMAIL_DOMAIN}"
                empleado_obj = await self.empleado_repo.get_by_email(db, emp_email)
                if not empleado_obj:
                    errors_log.append({"fila": row_num, "columna": "Usuario Email", "error": f"Empleado con email '{emp_email}' no existe en el sistema."})
                    omitted_count += 1
                    continue

            # 5. Equipo asignado (por IMEI)
            imei_val = str(row["imei"]).strip() if pd.notna(row["imei"]) else None
            equipo_obj = None
            if imei_val:
                # Si el imei viene formateado como float científico o tiene .0, limpiarlo
                if imei_val.endswith(".0"):
                    imei_val = imei_val[:-2]
                equipo_obj = await self.equipo_repo.get_by_imei(db, imei_val)
                if not equipo_obj:
                    errors_log.append({"fila": row_num, "columna": "IMEI", "error": f"Equipo con IMEI '{imei_val}' no existe en el sistema."})
                    omitted_count += 1
                    continue

            # --- PREPARACIÓN DE VALORES DECIMALES Y NUMÉRICOS ---
            costo_mensual_val = plan_obj.costo
            saldo_val = Decimal(str(row["saldo"])) if pd.notna(row["saldo"]) else Decimal("0.0")
            credito_val = Decimal(str(row["credito"])) if pd.notna(row["credito"]) else Decimal("0.0")
            
            megas_asignados_val = int(row["megas"]) if pd.notna(row["megas"]) and str(row["megas"]).isdigit() else plan_obj.megas
            minutos_val = int(row["minutos"]) if pd.notna(row["minutos"]) and str(row["minutos"]).isdigit() else plan_obj.minutos
            sms_val = int(row["sms"]) if pd.notna(row["sms"]) and str(row["sms"]).isdigit() else plan_obj.sms

            # --- OPERACIÓN EN BASE DE DATOS (CREATE O UPDATE) ---
            existing_line = await self.linea_repo.get_by_numero(db, numero_val)
            
            # Normalizar estado según las nuevas especificaciones (Vigente, Corte temporal, Retirado)
            estado_val = "Vigente"
            if pd.notna(row["estado"]):
                est_raw = str(row["estado"]).strip().lower()
                if any(x in est_raw for x in ["vigen", "activ", "disp", "ok"]):
                    estado_val = "Vigente"
                elif any(x in est_raw for x in ["corte", "suspend", "temp"]):
                    estado_val = "Corte temporal"
                elif any(x in est_raw for x in ["retir", "baja", "inactiv"]):
                    estado_val = "Retirado"
            
            line_data = {
                "numero": numero_val,
                "iccid": iccid_val,
                "operadora_id": operadora_obj.id,
                "estado": estado_val,
                "ciudad_id": ciudad_obj.id,
                "departamento": ciudad_obj.departamento,
                "pais": ciudad_obj.pais,
                "plan_id": plan_obj.id,
                "costo_mensual": costo_mensual_val,
                "saldo_disponible": saldo_val,
                "credito": credito_val,
                "megas_asignados": megas_asignados_val,
                "minutos": minutos_val,
                "sms": sms_val,
                "empleado_id": empleado_obj.id if empleado_obj else None,
                "fecha_asignacion": date.today() if empleado_obj else None,
                "equipo_id": equipo_obj.id if equipo_obj else None,
                "factura": str(row["factura"]).strip() if pd.notna(row["factura"]) else None,
                "contrato": str(row["contrato"]).strip() if pd.notna(row["contrato"]) else None,
                "observaciones": str(row["notas"]).strip() if pd.notna(row["notas"]) else "Línea importada."
            }

            if existing_line:
                if actualizar_existentes:
                    # Guardar estado anterior para historial
                    old_state = f"Estado: {existing_line.estado}, Asignado a Empleado ID: {existing_line.empleado_id}"
                    
                    await self.linea_repo.update(db, db_obj=existing_line, obj_in_data=line_data, current_user_id=current_user_id)
                    
                    new_state = f"Estado: {line_data['estado']}, Asignado a Empleado ID: {line_data['empleado_id']}"
                    
                    # Generar Historial
                    hist = Historial(
                        usuario_realizo_id=current_user_id,
                        ip="127.0.0.1",
                        accion="Importación - Actualización",
                        detalle=f"Línea {numero_val} actualizada vía Excel. Antes: {old_state}. Después: {new_state}."
                    )
                    db.add(hist)
                    updated_count += 1
                else:
                    errors_log.append({"fila": row_num, "columna": "Numero", "error": f"Línea {numero_val} ya existe en el sistema. Se omitió la actualización."})
                    omitted_count += 1
            else:
                # Crear nueva
                new_line = await self.linea_repo.create(db, obj_in_data=line_data, current_user_id=current_user_id)
                
                # Generar Historial
                hist = Historial(
                    usuario_realizo_id=current_user_id,
                    ip="127.0.0.1",
                    accion="Importación - Creación",
                    detalle=f"Línea {numero_val} creada vía Excel. Estado: {line_data['estado']}."
                )
                db.add(hist)
                inserted_count += 1

        # --- GUARDAR REGISTRO DE IMPORTACIÓN ---
        err_details_str = None
        if errors_log:
            import json
            err_details_str = json.dumps(errors_log, ensure_ascii=False)
            
        importacion = Importacion(
            usuario_id=current_user_id,
            nombre_archivo=filename,
            registros_insertados=inserted_count,
            registros_actualizados=updated_count,
            registros_omitidos=omitted_count,
            errores=err_details_str
        )
        db.add(importacion)
        await db.commit()

        return {
            "success": True,
            "registros_insertados": inserted_count,
            "registros_actualizados": updated_count,
            "registros_omitidos": omitted_count,
            "errores_encontrados": len(errors_log),
            "detalles_errores": errors_log
        }

    def generate_error_excel(self, errors_list: List[Dict[str, Any]]) -> bytes:
        """
        Genera un archivo Excel binario que detalla los errores de importación.
        """
        if not errors_list:
            df = pd.DataFrame(columns=["Fila", "Columna", "Error"])
        else:
            df = pd.DataFrame(errors_list)
            # Renombrar columnas para el reporte
            df.columns = ["Fila", "Columna", "Detalle de Error"]

        output = io.BytesIO()
        with pd.ExcelWriter(output, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Errores de Importación")
        
        return output.getvalue()
