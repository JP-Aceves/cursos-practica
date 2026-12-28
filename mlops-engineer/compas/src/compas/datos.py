"""De las fotos de los lunes a dos tablas: con qué se aprende y con qué se examina."""

from pathlib import Path

import pandas as pd

RASGOS = [
    "centro",
    "edad",
    "cuota",
    "meses",
    "visitas_4s",
    "visitas_previas_4s",
    "dias_sin_venir",
    "pagos_fallidos",
]


def leer(carpeta: str | Path, hoy: str) -> tuple[pd.DataFrame, pd.DataFrame]:
    fotos = [
        f
        for f in sorted(Path(carpeta).glob("socios-*.parquet"))
        if f.stem.removeprefix("socios-") <= hoy
    ]
    bajas = pd.read_parquet(f"{carpeta}/bajas.parquet")
    return (
        pd.concat(map(pd.read_parquet, fotos), ignore_index=True),
        bajas[bajas.fecha_baja <= hoy],
    )


def etiquetar(
    fotos: pd.DataFrame, bajas: pd.DataFrame, hoy: str, plazo: int
) -> pd.DataFrame:
    """Solo las fotos con el plazo cumplido: de las demás aún no se sabe el final."""
    maduras = fotos[fotos.semana + pd.Timedelta(days=plazo) <= pd.Timestamp(hoy)]
    t = maduras.merge(bajas, on="socio", how="left")
    t["baja"] = (t.fecha_baja - t.semana).dt.days.between(0, plazo - 1).astype(int)
    return t.drop(columns="fecha_baja")


def partir(
    t: pd.DataFrame, semanas: int, plazo: int
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """El examen son las últimas semanas. Lo aprendido se sabía antes de la primera."""
    primera = sorted(t.semana.unique())[-semanas]
    return (t[t.semana + pd.Timedelta(days=plazo) <= primera], t[t.semana >= primera])
