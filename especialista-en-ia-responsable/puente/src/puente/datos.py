"""Leer las solicitudes y partirlas sin que nadie esté en los dos lados."""

import numpy as np
import pandas as pd

from puente.generar import DATOS

RASGOS = ["experiencia", "certificado", "turnos", "hueco", "viaje"]
SIN_HUECO = [r for r in RASGOS if r != "hueco"]


def cargar() -> pd.DataFrame:
    df = pd.read_csv(DATOS / "solicitudes.csv", parse_dates=["fecha"])
    df["prueba"] = df["prueba"].astype("boolean")
    return df


def partir(df: pd.DataFrame, parte=1 / 3, semilla=1):
    """Reparte personas, no solicitudes. Devuelve entrenar y probar."""
    rng = np.random.default_rng(semilla)
    gente = df["persona"].unique()
    fuera = rng.choice(gente, int(len(gente) * parte), replace=False)
    probar = df["persona"].isin(fuera)
    return df[~probar].copy(), df[probar].copy()


def con_prueba(df: pd.DataFrame) -> pd.DataFrame:
    """Solo las solicitudes en las que se hizo la prueba a todos."""
    df = df[df["prueba"].notna()].copy()
    df["prueba"] = df["prueba"].astype(int)
    return df
