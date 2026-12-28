"""Inventa las candidaturas de Puente. Ninguna persona es real.

La verdad está aquí, a la vista: para el puesto cuentan la experiencia,
el certificado, el viaje y los turnos. Ni el sexo ni los meses sin
trabajar cambian nada. Quien decidía a mano, en cambio, castigaba los dos.
"""

from pathlib import Path

import numpy as np
import pandas as pd

DATOS = Path("datos")
PUESTOS = ["almacén", "tienda", "cocina", "limpieza"]


def sigmoide(x):
    return 1 / (1 + np.exp(-x))


def generar(semilla=7, personas=14_000) -> pd.DataFrame:
    rng = np.random.default_rng(semilla)
    mujer = rng.random(personas) < 0.44
    gente = pd.DataFrame(
        {
            "persona": np.arange(personas) + 100_000,
            "sexo": np.where(mujer, "M", "H"),
            "edad": rng.integers(18, 63, personas),
            "experiencia": rng.gamma(2.0, 2.0, personas).round(1),
            "certificado": rng.random(personas) < 0.35,
            "turnos": np.where(
                mujer,
                rng.choice([1, 2, 3], personas, p=[0.42, 0.33, 0.25]),
                rng.choice([1, 2, 3], personas, p=[0.25, 0.35, 0.40]),
            ),
            "hueco": np.where(
                mujer,
                rng.gamma(1.4, 10.0, personas),
                rng.gamma(1.1, 5.0, personas),
            )
            .round()
            .astype(int),
        }
    )
    gente["casa"] = rng.gamma(4.0, 9.0, personas)
    gente["puesto"] = rng.choice(
        PUESTOS, personas, p=[0.45, 0.25, 0.18, 0.12]
    )
    veces = rng.choice([1, 2, 3, 4], personas, p=[0.4, 0.3, 0.2, 0.1])
    df = gente.loc[gente.index.repeat(veces)].reset_index(drop=True)
    n = len(df)
    # El hueco de cada solicitud no es exacto: la gente redondea
    df["hueco"] = (df["hueco"] + rng.integers(-1, 2, n)).clip(0)
    df["viaje"] = (df.pop("casa") + rng.normal(0, 3, n)).round()
    df["viaje"] = df["viaje"].clip(5, 120).astype(int)
    df["fecha"] = pd.Timestamp("2025-01-07") + pd.to_timedelta(
        rng.integers(0, 600, n), unit="D"
    )
    apto = (
        -1.0
        + 0.28 * df["experiencia"].clip(upper=8)
        + 1.0 * df["certificado"]
        - 0.030 * df["viaje"]
        + 0.55 * (df["turnos"] - 1)
    )
    df["prueba"] = rng.random(n) < sigmoide(apto)
    # Lo que hacía el equipo: la misma idea, con dos castigos de más
    mano = rng.normal(0, 1.6, personas)[df["persona"] - 100_000]
    castigo = 0.045 * df["hueco"] + 0.45 * (df["sexo"] == "M")
    df["llamada"] = rng.random(n) < sigmoide(1.3 * apto - castigo + mano)
    # Se apunta después de llamar. No existe cuando llega la solicitud
    df["nota_entrevista"] = np.where(
        df["llamada"], rng.integers(4, 11, n), 0
    )
    # La prueba solo se hizo a todo el mundo de enero a junio de 2026
    todos = df["fecha"].between("2026-01-01", "2026-06-30")
    df["prueba"] = df["prueba"].astype("boolean").where(todos)
    df = df.sort_values(["fecha", "persona"]).reset_index(drop=True)
    df.insert(0, "solicitud", np.arange(n) + 1)
    return df


if __name__ == "__main__":
    DATOS.mkdir(exist_ok=True)
    tabla = generar()
    tabla.to_csv(DATOS / "solicitudes.csv", index=False)
    print(len(tabla), "solicitudes de", tabla["persona"].nunique())
