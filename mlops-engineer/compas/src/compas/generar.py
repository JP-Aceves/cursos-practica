"""Inventa a los socios de Compás. La verdad está escrita aquí."""

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

LUNES = pd.date_range("2026-01-05", "2026-12-28", freq="W-MON")
APP = pd.Timestamp("2026-10-05")  # la app nueva apunta una visita cada vez que se abre
CON_APP = [2, 5, 6, 9, 11, 14]  # y solo está en seis centros
SUBIDA = pd.Timestamp("2026-11-02")  # la cuota completa pasa de 39 a 46 euros
CUOTA = np.array([24.0, 39.0, 62.0])
PLANES = np.array(["basica", "completa", "familiar"])


def temporada(dia: pd.Timestamp) -> float:
    return {7: 0.7, 8: 0.5, 1: 1.15, 9: 1.1}.get(dia.month, 1.0)


def generar(socios: int = 9000, semilla: int = 7) -> tuple[pd.DataFrame, pd.DataFrame]:
    rng = np.random.default_rng(semilla)
    n = socios
    previas = 9  # semanas de historia antes del 5 de enero
    semanas = LUNES[0] + pd.to_timedelta(7 * (np.arange(-previas, len(LUNES))), "D")
    edad = np.clip(rng.normal(37, 12, n), 16, 82).round()
    centro = rng.integers(1, 15, n)
    plan = rng.choice(3, n, p=[0.45, 0.4, 0.15])
    alta = rng.integers(
        -150, len(LUNES) - 6, n
    )  # semana de alta; negativa = antes de enero
    ganas = rng.gamma(1.9, 0.95, n)
    vivo = np.ones(n, bool)
    visitas = np.zeros((n, len(semanas)))
    ritmo = np.zeros((n, len(semanas)))  # visitas sin el efecto de la temporada
    fallidos = np.zeros((n, len(semanas)))
    ultima = np.zeros(n)
    filas, bajas = [], []
    for j, lunes in enumerate(semanas):
        k = j - previas
        activo = vivo & (alta <= k)
        antes = visitas[:, max(0, j - 8) : max(0, j - 4)].sum(1)
        cerca = visitas[:, max(0, j - 4) : j].sum(1)
        if k >= 0:
            con_app = (lunes >= APP) & np.isin(centro, CON_APP)
            falsas = np.where(con_app, rng.poisson(7, n), 0)
            parado = np.minimum((j - ultima) * 7, 90)
            precio = CUOTA[plan] + np.where((lunes >= SUBIDA) & (plan == 1), 7.0, 0.0)
            filas.append(
                pd.DataFrame(
                    {
                        "socio": np.arange(n),
                        "semana": lunes,
                        "centro": centro,
                        "edad": edad,
                        "plan": PLANES[plan],
                        "cuota": precio,
                        "meses": ((k - alta) / 4.35).round(1),
                        "visitas_4s": cerca + falsas,
                        "visitas_previas_4s": antes,
                        "dias_sin_venir": np.where(
                            con_app, np.minimum(parado, 3), parado
                        ),
                        "pagos_fallidos": fallidos[:, max(0, j - 8) : j].sum(1),
                    }
                )[activo]
            )
        # el riesgo de irse esta semana: esta es la verdad
        nivel = ritmo[:, max(0, j - 4) : j].mean(1) if j else ritmo[:, 0]
        nivel_antes = ritmo[:, max(0, j - 8) : max(1, j - 4)].mean(1)
        impago = fallidos[:, max(0, j - 8) : j].sum(1) > 0
        z = (
            -3.55
            - 0.95 * np.minimum(nivel, 4)
            + 0.8 * np.clip(nivel_antes - nivel, 0, 3)
            + 1.5 * impago
            + 0.8 * ((k - alta) < 14)
            - 0.3 * np.log1p(np.maximum(k - alta, 0) / 13)
            - 0.012 * (edad - 37)
        )
        if lunes >= SUBIDA:
            z = z + np.where((plan == 1) & (nivel > 0.8), 2.2, 0.0)
        se_va = activo & (rng.random(n) < 1 / (1 + np.exp(-z)))
        if k >= 0:
            bajas.append(
                pd.DataFrame(
                    {
                        "socio": np.flatnonzero(se_va),
                        "fecha_baja": lunes + pd.Timedelta(days=int(j % 7)),
                    }
                )
            )
        vivo &= ~se_va
        ganas = np.clip(ganas * np.exp(rng.normal(-0.012, 0.16, n)), 0.02, 6)
        visitas[:, j] = np.where(activo, rng.poisson(ganas * temporada(lunes)), 0)
        ritmo[:, j] = visitas[:, j] / temporada(lunes)
        fallidos[:, j] = np.where(activo, rng.random(n) < 0.012, 0)
        ultima = np.where(visitas[:, j] > 0, j, np.maximum(ultima, alta + previas))
    enteros = {
        c: "int64"
        for c in (
            "centro",
            "edad",
            "visitas_4s",
            "visitas_previas_4s",
            "dias_sin_venir",
            "pagos_fallidos",
        )
    }
    return pd.concat(filas).astype(enteros), pd.concat(bajas, ignore_index=True)


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--hasta", default="2026-06-29")
    a.add_argument("--salida", default="datos/crudo")
    o = a.parse_args()
    hasta = pd.Timestamp(o.hasta)
    fotos, bajas = generar()
    salida = Path(o.salida)
    salida.mkdir(parents=True, exist_ok=True)
    for semana, f in fotos[fotos.semana <= hasta].groupby("semana"):
        f.to_parquet(salida / f"socios-{semana:%Y-%m-%d}.parquet", index=False)
    bajas[bajas.fecha_baja <= hasta].to_parquet(salida / "bajas.parquet", index=False)
    print(f"{(fotos.semana <= hasta).sum()} filas hasta {hasta:%d/%m/%Y}")


if __name__ == "__main__":
    main()
