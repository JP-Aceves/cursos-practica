"""¿Sirve la llamada de bienvenida? Sin experimento, con un dibujo y un ajuste."""
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf


def por_estratos(d):
    """Compara dentro de cada número de incidencias y pondera por su tamaño."""
    d = d.assign(tramo=d["incidencias"].clip(upper=3))
    t = d.pivot_table(index="tramo", columns="llamada", values="baja").set_axis(["sin", "con"], axis=1)
    t["dif"], t["clientes"] = t["con"] - t["sin"], d["tramo"].value_counts()
    return t, np.average(t["dif"], weights=t["clientes"])


def coeficiente(d, formula):
    m = smf.ols(formula, d).fit(cov_type="HC3")
    bajo, alto = 100 * m.conf_int().loc["llamada"]
    return f"{100 * m.params['llamada']:+.1f} (de {bajo:.1f} a {alto:.1f})  {formula}"


def efecto_de_verdad(d):
    """Solo posible aquí: el generador dice qué pasaría con y sin llamada."""
    z = (-2.1 + .75 * d["incidencias"] + .50 * d["pausas"]
         + .40 * (d["canal"] == "redes") - .50 * (d["canal"] == "amigo"))
    p = lambda z: 1 / (1 + np.exp(-z))
    return 100 * (p(z - .45) - p(z)).mean()


if __name__ == "__main__":
    d = pd.read_parquet("datos/clientes.parquet")
    tabla, efecto = por_estratos(d)
    print((100 * tabla[["sin", "con", "dif"]]).round(1).join(tabla["clientes"]))
    print("a ojo:", round(100 * d.groupby("llamada")["baja"].mean().diff().iloc[-1], 1),
          "· por estratos:", round(100 * efecto, 1), "· de verdad:", round(efecto_de_verdad(d), 1))
    print(coeficiente(d, "baja ~ llamada"))
    print(coeficiente(d, "baja ~ llamada + incidencias"))
    print(coeficiente(d, "baja ~ llamada + incidencias + pausas + canal"))
    print(coeficiente(d, "baja ~ llamada + incidencias + cupon_retencion"))
