"""Mirar Criba cada mes sin saber todavía quién valía."""

import joblib
import pandas as pd
from scipy.stats import ks_2samp

from puente.criba import corte, puntuar
from puente.datos import SIN_HUECO, cargar
from puente.generar import DATOS

# Lo que puede salir en el formulario. Fuera de aquí, es raro
RANGOS = {"experiencia": (0, 45), "turnos": (1, 3), "viaje": (5, 120)}


def distancia(antes, ahora) -> float:
    """De 0 (mismo reparto) a 1 (no se parecen en nada)."""
    return float(ks_2samp(antes, ahora).statistic)


def normales(tabla) -> float:
    """Parte de las solicitudes con todo dentro de su rango."""
    bien = pd.Series(True, index=tabla.index)
    for que, (de, a) in RANGOS.items():
        bien &= tabla[que].between(de, a)
    return float(bien.mean())


def razon(elegida, sexo) -> float:
    tasa = pd.Series(elegida).groupby(sexo.to_numpy()).mean()
    return float(tasa["M"] / tasa["H"]) if tasa["H"] else float("nan")


def mirar(modelo, antes, mes, umbral) -> dict:
    puntos = puntuar(modelo, mes)
    columnas = {c: distancia(antes[c], mes[c]) for c in SIN_HUECO}
    peor = max(columnas, key=columnas.get)
    return {
        "solicitudes": len(mes),
        "normales": normales(mes),
        "cambia más": peor,
        "distancia": columnas[peor],
        "elige": float((puntos >= umbral).mean()),
        "razón": razon(puntos >= umbral, mes["sexo"]),
    }


def estropear(mes, como) -> pd.DataFrame:
    """Tres cosas que pasan de verdad en un formulario."""
    if como == "viaje en segundos":
        return mes.assign(viaje=mes["viaje"] * 60)
    if como == "solo se marca un turno":
        return mes.assign(turnos=1)
    if como == "tienda en las afueras":
        return mes.assign(viaje=(mes["viaje"] + 15).clip(upper=120))
    return mes


if __name__ == "__main__":
    df = cargar()
    m = joblib.load(DATOS / "criba-2.joblib")
    antes = df[df["fecha"].between("2026-01-01", "2026-06-30")]
    umbral = corte(puntuar(m, antes))
    filas = {}
    for mes in ("2026-07", "2026-08"):
        filas[mes] = mirar(
            m, antes, df[df["fecha"].dt.strftime("%Y-%m") == mes], umbral
        )
    agosto = df[df["fecha"].dt.strftime("%Y-%m") == "2026-08"]
    for como in ("viaje en segundos", "solo se marca un turno",
                 "tienda en las afueras"):  # fmt: skip
        filas[como] = mirar(m, antes, estropear(agosto, como), umbral)
    print(pd.DataFrame(filas).T.to_string(float_format="{:.2f}".format))
    # Falsas alarmas: veinte meses normales, cuatro columnas, p < 0,05
    saltan = total = 0
    for _, t in df.groupby(df["fecha"].dt.strftime("%Y-%m")):
        resto = df.drop(t.index)
        for c in SIN_HUECO:
            total += 1
            saltan += ks_2samp(resto[c], t[c]).pvalue < 0.05
    print(f"en meses normales salta {saltan} de {total} veces con p < 0,05")
