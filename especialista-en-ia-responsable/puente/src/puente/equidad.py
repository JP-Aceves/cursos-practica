"""Las tasas de cada grupo, con sus intervalos."""

import joblib
import numpy as np

from puente.criba import corte, puntuar
from puente.datos import cargar, con_prueba, partir
from puente.generar import DATOS
from puente.tasas import escrita, permutacion, remuestreo


def por_grupo(tabla, elegida, grupo="sexo") -> dict:
    salen = {}
    for g, t in tabla.assign(elegida=elegida).groupby(grupo):
        apta = t["prueba"] == 1
        salen[g] = {
            "elegida": (t["elegida"].sum(), len(t)),
            "apta y elegida": (t["elegida"][apta].sum(), apta.sum()),
            "no apta y elegida": (t["elegida"][~apta].sum(), (~apta).sum()),
            "elegida y apta": (
                apta[t["elegida"]].sum(),
                t["elegida"].sum(),
            ),
        }
    return salen


def razon(tabla, columna="elegida") -> float:
    tasa = tabla.groupby("sexo")[columna].mean()
    return float(tasa["M"] / tasa["H"])


if __name__ == "__main__":
    _, probar = partir(cargar())
    probar = con_prueba(probar)
    for v in "12":
        puntos = puntuar(joblib.load(DATOS / f"criba-{v}.joblib"), probar)
        probar["elegida"] = puntos >= corte(puntos)
        print("versión", v)
        for g, cuentas in por_grupo(probar, probar["elegida"]).items():
            for nombre, (k, n) in cuentas.items():
                print(f"  {g} {nombre:18} {escrita(k, n)}")
        bajo, alto = remuestreo(probar, razon)
        print(f"  razón {razon(probar):.2f} ({bajo:.2f} a {alto:.2f})")
        p = permutacion(probar["elegida"], probar["sexo"] == "M")
        print(
            f"  por azar saldría una de cada {round(1 / p)} veces o menos"
        )
    t = np.where(probar["llamada"], 1, 0)
    probar["antes"] = t
    print(f"el equipo, a mano: razón {razon(probar, 'antes'):.2f}")
