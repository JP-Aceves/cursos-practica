"""El intervalo de datos de una ejecución, en la zona de Trastienda."""
from datetime import datetime
from zoneinfo import ZoneInfo

MADRID = ZoneInfo("Europe/Madrid")


def ventana(inicio: datetime, fin: datetime) -> tuple[datetime, datetime, str]:
    """Devuelve (desde, hasta, fecha) con el intervalo [desde, hasta) en hora de Madrid."""
    if inicio is None or fin is None:
        raise ValueError("Ejecución sin intervalo de datos: lánzala con fecha o con backfill")
    desde, hasta = inicio.astimezone(MADRID), fin.astimezone(MADRID)
    if hasta <= desde:
        raise ValueError(f"Intervalo vacío o al revés: {desde} - {hasta}")
    return desde, hasta, desde.date().isoformat()
