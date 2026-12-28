"""Las cajas de cada día: descomponer, y las bases que hay que superar."""
import numpy as np
import pandas as pd
from statsmodels.tsa.seasonal import STL


def leer():
    return pd.read_csv("datos/demanda.csv", parse_dates=["fecha"]).set_index("fecha")["cajas"].asfreq("D")


def descomponer(s):
    """En logaritmos: el lunes no suma cajas, multiplica."""
    r = STL(np.log(s), period=7, robust=True).fit()
    semana = np.exp(r.seasonal.groupby(s.index.day_of_week).mean())
    return np.exp(r.trend), semana, r.resid


def ingenua(pasado, dias):
    return np.repeat(pasado.iloc[-1], dias)


def semana_pasada(pasado, dias):
    return np.resize(pasado.iloc[-7:], dias)


def cuatro_semanas(pasado, dias):
    """La media de los cuatro últimos lunes, para el lunes."""
    return np.resize(pasado.iloc[-28:].to_numpy().reshape(4, 7).mean(axis=0), dias)


def mae(real, previsto):
    return np.abs(np.asarray(real) - np.asarray(previsto)).mean()


def wape(real, previsto):
    return 100 * np.abs(np.asarray(real) - np.asarray(previsto)).sum() / np.sum(real)


if __name__ == "__main__":
    s = leer()
    tendencia, semana, resto = descomponer(s)
    print("cajas al día:", s.resample("YS").mean().round().to_dict())
    print("tendencia: de", round(tendencia.iloc[30]), "a", round(tendencia.iloc[-1]))
    print("semana:", semana.round(2).to_list())
    print("lo que queda sin explicar: %.1f %%" % (100 * resto.std()))
    pasado, real = s[:-14], s[-14:]
    for f in (ingenua, semana_pasada, cuatro_semanas):
        p = f(pasado, 14)
        print("%-15s error %5.1f cajas · %4.1f %%" % (f.__name__, mae(real, p), wape(real, p)))
