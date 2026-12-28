"""Reparto de tarde en Valencia desde la semana 21, con Madrid de control."""
import pandas as pd
import statsmodels.formula.api as smf

d = pd.read_csv("datos/bajas_ciudad.csv")
d["tasa"] = 100 * d["bajas"] / d["activos"]
d["valencia"] = (d["ciudad"] == "Valencia").astype(int)
d["despues"] = (d["semana"] >= 21).astype(int)


def dif_en_dif(d):
    m = smf.ols("tasa ~ valencia * despues", d).fit(cov_type="HC3")
    bajo, alto = m.conf_int().loc["valencia:despues"]
    return m.params["valencia:despues"], bajo, alto


if __name__ == "__main__":
    t = d.pivot_table(index="ciudad", columns="despues", values="tasa").set_axis(["antes", "despues"], axis=1)
    t["cambio"] = t["despues"] - t["antes"]
    print(t.round(2))
    print("diferencia en diferencias: %.2f (de %.2f a %.2f)" % dif_en_dif(d))
    # Prueba de placebo: solo semanas de antes, con un cambio inventado en la 11
    antes = d[d["semana"] <= 20].assign(despues=lambda x: (x["semana"] >= 11).astype(int))
    print("placebo en la semana 11: %.2f (de %.2f a %.2f)" % dif_en_dif(antes))
