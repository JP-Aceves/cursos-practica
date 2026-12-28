"""El trabajo de quien audita: sacar una muestra, mirarla y rehacer
las cuentas que le han dado."""

import math

import joblib
import numpy as np
import pandas as pd

from puente.criba import corte, puntuar
from puente.datos import cargar, con_prueba, partir
from puente.generar import DATOS
from puente.tasas import escrita


def cuantos(fallo_maximo=0.05, confianza=0.95) -> int:
    """Expedientes sin ningún fallo que hacen falta para poder decir
    que fallan menos de `fallo_maximo`."""
    return math.ceil(math.log(1 - confianza) / math.log(1 - fallo_maximo))


def revisiones(tabla, semilla=5) -> pd.DataFrame:
    """Las decisiones de un mes. Inventadas, con fallos dentro."""
    rng = np.random.default_rng(semilla)
    n = len(tabla)
    cambia = rng.random(n) < 0.15
    return pd.DataFrame(
        {
            "solicitud": tabla["solicitud"].to_numpy(),
            "segundos": rng.gamma(5, 12, n).round(),
            "cambia": cambia,
            "motivo": ~cambia | (rng.random(n) < 0.6),
            "dias": rng.poisson(3.2, n),
        }
    )


def sacar(tabla, n, semilla) -> pd.DataFrame:
    """La semilla se escribe en el papel: otra persona saca la misma."""
    return tabla.sample(n, random_state=semilla).sort_values("solicitud")


def pruebas(m) -> dict:
    return {
        "se miró diez segundos o más": m["segundos"] >= 10,
        "si se cambió, dice por qué": m["motivo"],
        "se contestó en siete días": m["dias"] <= 7,
    }


def rehacer() -> dict:
    """Las cifras de la ficha, calculadas otra vez desde los datos."""
    _, probar = partir(cargar())
    probar = con_prueba(probar)
    p = puntuar(joblib.load(DATOS / "criba-2.joblib"), probar)
    sale = probar.assign(elegida=p >= corte(p))
    tasa = sale.groupby("sexo")["elegida"].mean()
    return {
        "casos": len(sale),
        "acierto_llamadas": float(sale[sale["elegida"]]["prueba"].mean()),
        "razon_seleccion": float(tasa["M"] / tasa["H"]),
    }


if __name__ == "__main__":
    n = cuantos()
    df = cargar()
    mes = revisiones(df[df["fecha"].dt.strftime("%Y-%m") == "2026-08"])
    print(f"hacen falta {n} de {len(mes)} para hablar de un 5 %")
    m = sacar(mes, n, semilla=20261214)
    print("las primeras:", m["solicitud"].head(5).tolist())
    for que, bien in pruebas(m).items():
        print(f"  {que}: fallan {escrita((~bien).sum(), len(m))}")
    con = m[m["cambia"]]
    print(f"  cambiadas: {len(con)}, sin motivo {(~con['motivo']).sum()}")
    # La pregunta era sobre las cambiadas: se saca la muestra de ahí
    otra = sacar(mes[mes["cambia"]], n, semilla=20261214)
    faltan = (~otra["motivo"]).sum()
    print(f"{n} solo de las cambiadas, sin motivo: {escrita(faltan, n)}")
    todas = mes[mes["cambia"]]
    print(
        f"y si se miran las {len(todas)}: {(~todas['motivo']).mean():.1%}"
    )
    print("la ficha, rehecha:", rehacer())
