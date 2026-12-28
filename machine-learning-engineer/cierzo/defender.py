"""Las tres preguntas que te harán: cuánto mejora, con qué seguridad, y dónde falla."""
import numpy as np
from sklearn.metrics import average_precision_score as ap

from base import arboles, envios, recta
from publicar import COLUMNAS, CORTE

LLAMADA, RETRASO, EVITA = 0.60, 9.0, 0.5       # euros por aviso, euros por retraso sin avisar, parte que el aviso evita


def intervalo(dias, nota, veces=1000):
    """Vuelve a sortear días enteros: los envíos de un mismo día se parecen."""
    azar, grupos = np.random.default_rng(0), [np.flatnonzero(dias == d) for d in np.unique(dias)]
    notas = [nota(np.concatenate([grupos[i] for i in azar.integers(0, len(grupos), len(grupos))])) for _ in range(veces)]
    return np.quantile(notas, [0.025, 0.975])


def ahorro(y, p, corte):
    avisa = p >= corte
    return (avisa & (y == 1)).sum() * RETRASO * EVITA - avisa.sum() * LLAMADA


def main():
    entreno, val, _ = envios()
    y, dias = val.tarde.to_numpy(), val.fecha.dt.date.to_numpy()
    p = {n: m.fit(entreno[COLUMNAS], entreno.tarde).predict_proba(val[COLUMNAS])[:, 1]
         for n, m in [("recta", recta()), ("árboles", arboles())]}
    dif = lambda i: ap(y[i], p["árboles"][i]) - ap(y[i], p["recta"][i])
    a, b = intervalo(dias, dif)
    print(f"mejora de AP {dif(np.arange(len(y))):.3f} · entre {a:.3f} y {b:.3f}")
    semanas = len(set(dias)) / 7
    for nombre, q in p.items():
        print(f"{nombre:8} avisa de {(q >= CORTE).mean():.1%} · acierta {y[q >= CORTE].mean():.1%} de los avisos · "
              f"{ahorro(y, q, CORTE) / semanas:.0f} € por semana")
    print(f"avisar a todos: {ahorro(y, np.ones(len(y)), 0) / semanas:.0f} € por semana")
    a, b = intervalo(dias, lambda i: ahorro(y[i], p["árboles"][i], CORTE) / semanas)
    print(f"ahorro de los árboles, entre {a:.0f} y {b:.0f} € por semana")
    for c in np.unique(val.centro):
        i = (val.centro == c).to_numpy()
        print(f"{c:10} {i.sum():5} envíos · tarde {y[i].mean():.1%} · AP {ap(y[i], p['árboles'][i]):.3f}")


if __name__ == "__main__":
    main()
