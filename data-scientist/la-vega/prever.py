"""Prever 14 días de cajas, examinando con muchos cortes y con un margen."""
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from series import cuatro_semanas, ingenua, leer, mae, semana_pasada, wape

DIAS = 14


def columnas(s):
    """Para cada día, solo lo que se sabría 14 días antes."""
    c = pd.DataFrame(index=s.index)
    for d in range(7):
        c[f"dia_{d}"] = (s.index.day_of_week == d).astype(int)
    c["agosto"] = (s.index.month == 8).astype(int)
    vuelta = 2 * np.pi * s.index.day_of_year / 365.25
    c["seno"], c["coseno"] = np.sin(vuelta), np.cos(vuelta)
    c["t"] = np.arange(len(s))
    for atras in (14, 21, 28):
        c[f"hace_{atras}"] = np.log(s.shift(atras))
    c["media_mes"] = np.log(s.shift(DIAS).rolling(28).mean())
    return c


def con_modelo(m):
    def prever(pasado, dias):
        futuro = pd.date_range(pasado.index[-1] + pd.Timedelta(days=1), periods=dias)
        c = columnas(pd.concat([pasado, pd.Series(np.nan, futuro)]))
        vistas = c.loc[pasado.index].dropna()
        m.fit(vistas, np.log(pasado[vistas.index]))
        return np.exp(m.predict(c.loc[futuro]))
    return prever


METODOS = {
    "ingenua": ingenua, "semana pasada": semana_pasada, "cuatro semanas": cuatro_semanas,
    "recta": con_modelo(make_pipeline(StandardScaler(), Ridge(1.0))),
    "boosting": con_modelo(HistGradientBoostingRegressor(max_iter=150, learning_rate=.05, random_state=0)),
}


def examinar(s, cortes=26):
    """Se planta en 26 fechas del último año y prevé los 14 días siguientes."""
    filas = []
    for i in range(cortes, 0, -1):
        pasado, real = s[: len(s) - i * DIAS], s[len(s) - i * DIAS: len(s) - (i - 1) * DIAS]
        for nombre, f in METODOS.items():
            filas.append(pd.DataFrame({"metodo": nombre, "corte": real.index[0], "fecha": real.index,
                                       "real": real.to_numpy(), "previsto": f(pasado, DIAS)}))
    return pd.concat(filas, ignore_index=True)


def margen(e, cubre=.8):
    """Entre qué dos porcentajes se movió el error de los cortes anteriores."""
    razon = e["real"] / e["previsto"]
    return razon.quantile([(1 - cubre) / 2, (1 + cubre) / 2]).to_list()


if __name__ == "__main__":
    s = leer()
    e = examinar(s)
    notas = e.groupby("metodo").apply(lambda t: pd.Series({"error": mae(t["real"], t["previsto"]),
                                                          "wape": wape(t["real"], t["previsto"]),
                                                          "sesgo": (t["previsto"] - t["real"]).mean()}))
    notas["frente_a_base"] = notas["error"] / notas.loc["semana pasada", "error"]
    print(notas.sort_values("error").round(2).to_string())
    por = e.assign(err=(e["real"] - e["previsto"]).abs()).pivot_table(index="corte", columns="metodo", values="err")
    print(por.idxmin(axis=1).value_counts().to_string())
    print("agosto:", por[por.index.month == 8].mean().round(1).to_dict())
    r = e[e["metodo"] == "recta"]
    antes, despues = r[r["corte"] < "2026-01-01"], r[r["corte"] >= "2026-01-01"]
    bajo, alto = margen(antes)
    dentro = despues["real"].between(despues["previsto"] * bajo, despues["previsto"] * alto).mean()
    print("margen del 80 %%: de x%.2f a x%.2f · en 2026 acierta el %.0f %%" % (bajo, alto, 100 * dentro))
    p = METODOS["recta"](s, DIAS)
    print("próximos 14 días:", p.round().astype(int).tolist(), "· total", round(p.sum()))
