"""Análisis de la prueba A/B, en el orden en que se hace."""
import numpy as np
import pandas as pd
from scipy import stats


def reparto(d):
    """Valor p de que el reparto sea 50/50. Por debajo de 0,0005, no se sigue."""
    return stats.chisquare(d["grupo"].value_counts()).pvalue


def diferencia(d, metrica):
    a, b = d.loc[d["grupo"] == "A", metrica], d.loc[d["grupo"] == "B", metrica]
    t = stats.ttest_ind(b, a, equal_var=False)
    bajo, alto = t.confidence_interval()
    return pd.Series({"A": a.mean(), "B": b.mean(), "dif": b.mean() - a.mean(),
                      "desde": bajo, "hasta": alto, "p": t.pvalue})


def mirar_cada_dia(veces=2000, dias=14, por_dia=850, semilla=6):
    """Sin diferencia real: ¿cuántas pruebas «ganan» si paras al primer p < 0,05?"""
    azar = np.random.default_rng(semilla)
    a = azar.binomial(por_dia, .10, (veces, dias)).cumsum(axis=1)
    b = azar.binomial(por_dia, .10, (veces, dias)).cumsum(axis=1)
    n = por_dia * np.arange(1, dias + 1)
    comun = (a + b) / (2 * n)
    z = (b - a) / n / np.sqrt(2 * comun * (1 - comun) / n)
    sale = np.abs(z) > 1.96
    return sale[:, -1].mean(), sale.any(axis=1).mean()


if __name__ == "__main__":
    for fichero in ("experimento_roto", "experimento"):
        d = pd.read_csv(f"datos/{fichero}.csv")
        print(f"\n{fichero}: {d['grupo'].value_counts().to_dict()} · p del reparto {reparto(d):.2g}")
        print(pd.DataFrame({m: diferencia(d, m) for m in ("alta", "ingreso")}).T.round(4))
        print(pd.crosstab(d["movil"], d["grupo"]))
    al_final, mirando = mirar_cada_dia()
    print(f"\nfalsas alarmas: mirando al final {al_final:.3f} · mirando cada día {mirando:.3f}")
