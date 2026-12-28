"""Mirar antes de modelar: resúmenes y dos gráficas."""
import matplotlib.pyplot as plt
import pandas as pd

d = pd.read_parquet("datos/clientes.parquet")
e = pd.read_parquet("datos/entregas.parquet")

print(e["retraso"].describe(percentiles=[.5, .9, .99]).round(1))
print(d.pivot_table(index="canal", columns="caja", values="baja").mul(100).round(1))

fig, (a, b) = plt.subplots(1, 2, figsize=(9, 3.5))
a.hist(e["retraso"].dropna(), bins=range(0, 121, 5))
a.set(title="La mitad llega con menos de 17 minutos", xlabel="Retraso (min)", ylabel="Entregas")
tasa = d.groupby(d["incidencias"].clip(upper=3))["baja"].agg(["mean", "size", "sem"])
b.errorbar(tasa.index, tasa["mean"] * 100, yerr=tasa["sem"] * 196, fmt="o-")
b.set(title="Cada incidencia pesa", xlabel="Incidencias (3 = 3 o más)", ylabel="Bajas (%)", ylim=(0, None))
fig.tight_layout()
fig.savefig("figuras/explorar.png", dpi=150)
