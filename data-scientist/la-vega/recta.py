"""Regresión lineal: una recta para explicar, con su duda."""
import pandas as pd
import statsmodels.formula.api as smf

d = pd.read_parquet("datos/clientes.parquet")
e = pd.read_parquet("datos/entregas.parquet")
g = (e[e["semana"] <= 4].groupby("cliente_id")
     .agg(gasto=("importe", "sum"), retraso=("retraso", "mean")).reset_index())
d = d.merge(g, on="cliente_id", validate="one_to_one")
d["baja_pp"] = 100 * d["baja"]                    # en puntos porcentuales


def tabla(formula):
    m = smf.ols(formula, d).fit(cov_type="HC3")   # error estándar robusto
    t = m.conf_int().set_axis(["desde", "hasta"], axis=1)
    t.insert(0, "coef", m.params)
    print(f"\n{formula}   R² = {m.rsquared:.2f}\n{t.round(1)}")
    return m


if __name__ == "__main__":
    m = tabla("gasto ~ caja")
    print("residuos: mediana", round(m.resid.median(), 1), "· máximo", round(m.resid.max(), 1))
    tabla("retraso ~ ciudad")
    tabla("baja_pp ~ incidencias")
    tabla("baja_pp ~ llamada")
    tabla("baja_pp ~ llamada + incidencias")
