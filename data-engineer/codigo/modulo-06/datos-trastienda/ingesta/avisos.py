"""Avisos del pipeline. De momento escriben un JSON en lake/alertas/; un notificador de Slack o de correo
ocuparía el mismo sitio de BaseNotifier."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from airflow.sdk import BaseNotifier


def escribir_aviso(tipo: str, dag_id: str, detalle: dict) -> Path:
    carpeta = Path(os.environ.get("TRASTIENDA_ALERTAS", "lake/alertas"))
    carpeta.mkdir(parents=True, exist_ok=True)
    ahora = datetime.now(timezone.utc)
    ruta = carpeta / f"{ahora:%Y%m%dT%H%M%S%f}-{tipo}-{dag_id}.json"
    ruta.write_text(json.dumps({"tipo": tipo, "dag": dag_id, "detalle": detalle, "a": ahora.isoformat()},
                               ensure_ascii=False), encoding="utf-8")
    return ruta


MENSAJE = ("Falló {{ ti.task_id }} del día "
           "{{ data_interval_start.in_timezone('Europe/Madrid').strftime('%Y-%m-%d') }}")


class AvisoDeFallo(BaseNotifier):
    """Un aviso por tarea que falla del todo (sin reintentos que queden)."""

    template_fields = ("mensaje",)

    def __init__(self, mensaje: str = MENSAJE):
        super().__init__()
        self.mensaje = mensaje

    def notify(self, context):
        ti = context["ti"]
        escribir_aviso("fallo", ti.dag_id, {"tarea": ti.task_id, "intento": ti.try_number, "mensaje": self.mensaje})


def avisar_deadline(**contexto) -> None:
    escribir_aviso("deadline", contexto.get("dag_id", "?"), {"segundos": contexto.get("segundos")})
